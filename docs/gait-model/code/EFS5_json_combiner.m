%% EFS5_json_combiner_FIXED.m
% Combine 3 Theia files into 1 CSV
% Handles empty/bad pose frames safely
%
% Output columns:
% Trial, SourceFile, PersonID, Frame, TimeSec, Segment, M11 ... M44
%
% Key fix:
% - segments are NOT discarded just because some frames are empty or malformed
% - only valid frames with 16 values are written

clear; clc;

%% Select files
[fileNames, folderPath] = uigetfile('*.*', ...
    'Select the 3 Theia data files', ...
    'MultiSelect', 'on');

if isequal(fileNames, 0)
    error('No files were selected.');
end

if ischar(fileNames)
    fileNames = {fileNames};
end

if numel(fileNames) ~= 3
    error('Please select exactly 3 files.');
end

filePaths = fullfile(folderPath, fileNames);
outputCsv = fullfile(folderPath, 'Theia_Combined_Output.csv');

fprintf('Output CSV will be saved to:\n%s\n\n', outputCsv);

allRows = table();

%% Main loop
for f = 1:numel(filePaths)
    filePath = filePaths{f};

    fprintf('\n==============================\n');
    fprintf('Reading file %d of %d\n%s\n', f, numel(filePaths), filePath);
    fprintf('==============================\n');

    if ~isfile(filePath)
        warning('File not found: %s', filePath);
        continue;
    end

    rawText = fileread(filePath);

    try
        data = jsondecode(rawText);
    catch ME
        warning('Could not decode file as JSON:\n%s\n%s', filePath, ME.message);
        continue;
    end

    [~, trialName, ~] = fileparts(filePath);

    %% Frame rate
    if ~isfield(data, 'trial') || ~isfield(data.trial, 'frame_rate')
        warning('Missing trial.frame_rate in %s', filePath);
        continue;
    end
    frameRate = double(data.trial.frame_rate);
    fprintf('Frame rate: %.3f Hz\n', frameRate);

    %% Subjects
    if ~isfield(data, 'data') || ~isfield(data.data, 'subjects')
        warning('Missing data.subjects in %s', filePath);
        continue;
    end

    subjects = forceCell(data.data.subjects);
    fprintf('Number of subjects found: %d\n', numel(subjects));

    if isempty(subjects)
        warning('Subjects list empty in %s', filePath);
        continue;
    end

    for subjIdx = 1:numel(subjects)
        subj = subjects{subjIdx};

        if ~isstruct(subj)
            warning('Subject %d is not a struct in %s. Skipping.', subjIdx, filePath);
            continue;
        end

        %% Person ID
        if isfield(subj, 'id')
            personID = string(subj.id);
        else
            personID = "Person" + string(subjIdx);
        end

        fprintf('  Subject %d ID: %s\n', subjIdx, personID);

        %% Segments
        if ~isfield(subj, 'segments')
            warning('No segments field for subject %s in %s', personID, filePath);
            continue;
        end

        segments = forceCell(subj.segments);
        fprintf('  Number of segments found: %d\n', numel(segments));

        for segIdx = 1:numel(segments)
            seg = segments{segIdx};

            if ~isstruct(seg)
                warning('Segment %d for subject %s is not a struct. Skipping.', segIdx, personID);
                continue;
            end

            %% Segment name
            if isfield(seg, 'name')
                segName = string(seg.name);
            else
                segName = "Segment" + string(segIdx);
            end

            %% Choose pose field
            if isfield(seg, 'filtered_pose') && ~isempty(seg.filtered_pose)
                poseData = seg.filtered_pose;
                poseFieldUsed = "filtered_pose";
            elseif isfield(seg, 'pose') && ~isempty(seg.pose)
                poseData = seg.pose;
                poseFieldUsed = "pose";
            else
                fprintf('    Skipping %s: no pose data\n', segName);
                continue;
            end

            %% Convert pose data to valid N x 16 matrix + original frame numbers
            try
                [poseMat, validFrameIdx, numBadFrames] = convertPoseDataSafe(poseData);
            catch ME
                warning('Could not convert pose data for segment %s in %s\n%s', ...
                    segName, filePath, ME.message);
                continue;
            end

            if isempty(poseMat)
                fprintf('    Skipping %-12s : no valid frames in %s\n', segName, poseFieldUsed);
                continue;
            end

            nFrames = size(poseMat, 1);
            fprintf('    Segment %-12s -> %d valid frames', segName, nFrames);
            if numBadFrames > 0
                fprintf(' (%d bad/empty skipped)', numBadFrames);
            end
            fprintf('\n');

            %% Preserve original frame numbering from JSON
            Frame = validFrameIdx(:);
            TimeSec = Frame ./ frameRate;   % frame 0 => time 0

            Trial      = repmat(string(trialName), nFrames, 1);
            SourceFile = repmat(string(filePath), nFrames, 1);
            PersonID   = repmat(personID, nFrames, 1);
            Segment    = repmat(segName, nFrames, 1);

            Tseg = table(Trial, SourceFile, PersonID, Frame, TimeSec, Segment, ...
                poseMat(:,1),  poseMat(:,2),  poseMat(:,3),  poseMat(:,4), ...
                poseMat(:,5),  poseMat(:,6),  poseMat(:,7),  poseMat(:,8), ...
                poseMat(:,9),  poseMat(:,10), poseMat(:,11), poseMat(:,12), ...
                poseMat(:,13), poseMat(:,14), poseMat(:,15), poseMat(:,16), ...
                'VariableNames', { ...
                'Trial','SourceFile','PersonID','Frame','TimeSec','Segment', ...
                'M11','M12','M13','M14', ...
                'M21','M22','M23','M24', ...
                'M31','M32','M33','M34', ...
                'M41','M42','M43','M44'});

            allRows = [allRows; Tseg]; %#ok<AGROW>
        end
    end
end

%% Save output
if isempty(allRows)
    error(['No data was extracted.' newline ...
           'The raw files may contain only invalid pose rows, or the structure may differ.']);
end

writetable(allRows, outputCsv);

fprintf('\n========================================\n');
fprintf('Done.\n');
fprintf('CSV saved to:\n%s\n', outputCsv);
fprintf('Total rows written: %d\n', height(allRows));
fprintf('========================================\n');

%% ---------- Helper functions ----------

function c = forceCell(x)
    % Convert struct array / cell / scalar struct into cell array

    if isempty(x)
        c = {};
        return;
    end

    if iscell(x)
        c = x;
        return;
    end

    if isstruct(x)
        if numel(x) == 1
            c = {x};
        else
            c = arrayfun(@(k) x(k), 1:numel(x), 'UniformOutput', false);
        end
        return;
    end

    c = {x};
end

function [poseMat, validFrameIdx, numBadFrames] = convertPoseDataSafe(poseData)
    % Converts pose data into:
    %   poseMat      = N x 16 numeric matrix of valid frames
    %   validFrameIdx = original zero-based frame indices from the JSON
    %   numBadFrames  = how many empty/bad frames were skipped
    %
    % Rules:
    % - keep only rows/frames with exactly 16 numeric values
    % - skip [] or malformed rows
    % - DO NOT fail the whole segment because of one bad frame

    poseMat = [];
    validFrameIdx = [];
    numBadFrames = 0;

    %% Case 1: numeric
    if isnumeric(poseData)
        arr = double(poseData);

        % handle 16 x N
        if size(arr,1) == 16 && size(arr,2) ~= 16
            arr = arr.';
        end

        if isempty(arr)
            return;
        end

        if size(arr,2) ~= 16
            error('Numeric pose data is not N x 16. Got size %s.', mat2str(size(arr)));
        end

        % remove rows with NaN/Inf
        goodRows = all(isfinite(arr), 2);
        poseMat = arr(goodRows, :);

        % zero-based original frame indices
        validFrameIdx = find(goodRows) - 1;
        numBadFrames = sum(~goodRows);
        return;
    end

    %% Case 2: cell
    if iscell(poseData)
        n = numel(poseData);
        rows = cell(n,1);
        keep = false(n,1);

        for i = 1:n
            row = poseData{i};

            % empty frame
            if isempty(row)
                numBadFrames = numBadFrames + 1;
                continue;
            end

            % nested cell -> try flattening
            if iscell(row)
                try
                    row = cell2mat(row);
                catch
                    numBadFrames = numBadFrames + 1;
                    continue;
                end
            end

            % must be numeric after flattening
            if ~isnumeric(row)
                numBadFrames = numBadFrames + 1;
                continue;
            end

            row = double(row(:)).';

            if numel(row) ~= 16 || any(~isfinite(row))
                numBadFrames = numBadFrames + 1;
                continue;
            end

            rows{i} = row;
            keep(i) = true;
        end

        if any(keep)
            poseMat = vertcat(rows{keep});
            validFrameIdx = find(keep) - 1; % zero-based original frame indices
        end
        return;
    end

    error('Unsupported pose data type: %s', class(poseData));
end