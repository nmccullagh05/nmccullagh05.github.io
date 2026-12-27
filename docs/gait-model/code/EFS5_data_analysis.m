%% EFS5_data_analysis_overall_only_REVISED_STRIDE.m
% Computes OVERALL dataset averages from a combined Theia CSV
%
% Outputs:
%   1) Overall average stride length
%   2) Overall average peak shank angle
%   3) Overall average peak true knee angle
%
% Revised stride method:
% - Stride length is computed from pelvis forward displacement
%   between successive knee-peak events
%
% Important:
% - No per-trial averages are computed
% - Each metric uses every group that has the required segments
% - Groups are built from CLEANED SourceFile names
% - No CSV is saved

clear; clc;

%% Select combined CSV
[fileName, folderPath] = uigetfile('*.csv', 'Select the combined Theia CSV');

if isequal(fileName,0)
    error('No CSV file selected.');
end

csvPath = fullfile(folderPath, fileName);
data = readtable(csvPath);

fprintf('Loaded CSV:\n%s\n\n', csvPath);

%% Check required columns
requiredVars = {'SourceFile','Frame','TimeSec','Segment', ...
    'M11','M12','M13','M14', ...
    'M21','M22','M23','M24', ...
    'M31','M32','M33','M34'};

for i = 1:numel(requiredVars)
    if ~ismember(requiredVars{i}, data.Properties.VariableNames)
        error('Missing required column: %s', requiredVars{i});
    end
end

%% Position columns
data.X = data.M14;
data.Y = data.M24;
data.Z = data.M34;

%% Build clean grouping labels from SourceFile
sourceFiles = string(data.SourceFile);
cleanNames = strings(size(sourceFiles));

for i = 1:numel(sourceFiles)
    parts = regexp(char(sourceFiles(i)), '[\\/]', 'split');
    cleanNames(i) = string(parts{end});
end

data.Group = cleanNames;

groupValues = unique(data.Group);
nGroups = numel(groupValues);

fprintf('Grouping using cleaned SourceFile names.\n');
fprintf('Groups found:\n');
disp(groupValues);
fprintf('\n');

%% Global accumulators
allKneePeaks = [];
allShankPeaks = [];
allStrideLengths = [];

usedGroups_KneeShank = strings(0,1);
usedGroups_Stride = strings(0,1);

vertical = [0;0;1];

%% Loop through groups
for g = 1:nGroups
    groupVal = groupValues(g);
    groupData = data(data.Group == groupVal, :);

    fprintf('Processing group: %s\n', groupVal);

    if isempty(groupData)
        fprintf('  Group is empty after filtering.\n\n');
        continue;
    end

    segNames = lower(string(groupData.Segment));

    %% ============================
    %% A) KNEE + SHANK + STRIDE CORE
    %% Requires: right shank, right thigh, pelvis
    %% ============================
    rShank = groupData(matchesRightSegment(segNames, "shank"), :);
    rThigh = groupData(matchesRightSegment(segNames, "thigh"), :);
    pelvis = groupData(contains(segNames, "pelvis"), :);

    kneePeaks = [];
    kneeLocs = [];
    guidedShankPeaks = [];

    if ~isempty(rShank) && ~isempty(rThigh)
        rShank = sortrows(rShank, 'Frame');
        rThigh = sortrows(rThigh, 'Frame');

        commonFrames_TS = intersect(rShank.Frame, rThigh.Frame);
        rShank2 = rShank(ismember(rShank.Frame, commonFrames_TS), :);
        rThigh2 = rThigh(ismember(rThigh.Frame, commonFrames_TS), :);

        nFrames = min(height(rShank2), height(rThigh2));

        if nFrames >= 3
            %% Build shank angle signal
            shankAngle = zeros(nFrames,1);

            for i = 1:nFrames
                Rshank = [rShank2.M11(i) rShank2.M12(i) rShank2.M13(i);
                          rShank2.M21(i) rShank2.M22(i) rShank2.M23(i);
                          rShank2.M31(i) rShank2.M32(i) rShank2.M33(i)];

                zAxisShank = Rshank(:,3);
                val = dot(zAxisShank, vertical) / (norm(zAxisShank) * norm(vertical));
                val = max(min(val,1),-1);
                shankAngle(i) = acosd(val);
            end

            %% Build true knee angle signal
            kneeAngle = zeros(nFrames,1);

            for i = 1:nFrames
                Rthigh = [rThigh2.M11(i) rThigh2.M12(i) rThigh2.M13(i);
                          rThigh2.M21(i) rThigh2.M22(i) rThigh2.M23(i);
                          rThigh2.M31(i) rThigh2.M32(i) rThigh2.M33(i)];

                Rshank = [rShank2.M11(i) rShank2.M12(i) rShank2.M13(i);
                          rShank2.M21(i) rShank2.M22(i) rShank2.M23(i);
                          rShank2.M31(i) rShank2.M32(i) rShank2.M33(i)];

                Rrel = Rthigh' * Rshank;
                val = (trace(Rrel) - 1) / 2;
                val = max(min(val,1),-1);
                kneeAngle(i) = acosd(val);
            end

            %% Find knee peaks first
            kneeMinPeakDistance   = max(20, round(nFrames/10));
            kneeMinPeakHeight     = 40;
            kneeMinPeakProminence = 10;

            [kneePeaks, kneeLocs] = findpeaks(kneeAngle, ...
                'MinPeakDistance', kneeMinPeakDistance, ...
                'MinPeakHeight', kneeMinPeakHeight, ...
                'MinPeakProminence', kneeMinPeakProminence);

            %% Guided shank peaks near knee peaks
            searchRadius = round(kneeMinPeakDistance / 2);
            shankMinPeakHeight     = 30;
            shankMinPeakProminence = 6;

            for k = 1:numel(kneeLocs)
                leftIdx  = max(1, kneeLocs(k) - searchRadius);
                rightIdx = min(nFrames, kneeLocs(k) + searchRadius);

                localSignal = shankAngle(leftIdx:rightIdx);

                [localPeaks, ~] = findpeaks(localSignal, ...
                    'MinPeakHeight', shankMinPeakHeight, ...
                    'MinPeakProminence', shankMinPeakProminence);

                if ~isempty(localPeaks)
                    guidedShankPeaks(end+1,1) = max(localPeaks); %#ok<AGROW>
                end
            end

            if ~isempty(kneePeaks)
                allKneePeaks = [allKneePeaks; kneePeaks(:)]; %#ok<AGROW>
            end
            if ~isempty(guidedShankPeaks)
                allShankPeaks = [allShankPeaks; guidedShankPeaks(:)]; %#ok<AGROW>
            end

            if ~isempty(kneePeaks) || ~isempty(guidedShankPeaks)
                usedGroups_KneeShank(end+1,1) = groupVal; %#ok<AGROW>
            end

            fprintf('  Knee/shank data used. Knee peaks: %d, Shank peaks: %d\n', ...
                numel(kneePeaks), numel(guidedShankPeaks));
        else
            fprintf('  Knee/shank data present but too short after frame matching.\n');
        end
    else
        fprintf('  Missing right shank or right thigh -> skipped for knee/shank metrics.\n');
    end

    %% ============================
    %% B) REVISED STRIDE METRIC
    %% Requires: pelvis + valid knee peaks
    %% ============================
    if ~isempty(pelvis) && numel(kneeLocs) >= 2
        pelvis = sortrows(pelvis, 'Frame');

        % To align pelvis with knee events, use pelvis frames that match the
        % already matched thigh/shank frame sequence.
        % We use rThigh2/rShank2 matched frames if they exist.
        if exist('rThigh2', 'var') && exist('rShank2', 'var') && ~isempty(rThigh2) && ~isempty(rShank2)
            matchedFrames = rThigh2.Frame;  % same as matched thigh/shank frame set
            pelvis2 = pelvis(ismember(pelvis.Frame, matchedFrames), :);
            pelvis2 = sortrows(pelvis2, 'Frame');

            % Keep only common frames in exact order of matchedFrames
            [isMember, loc] = ismember(matchedFrames, pelvis2.Frame);
            matchedFrames2 = matchedFrames(isMember);
            pelvis2 = pelvis2(loc(isMember), :);

            % Knee locations refer to the matched thigh/shank arrays
            % so we need pelvis2 length to support those same indices
            validKneeLocs = kneeLocs(kneeLocs <= height(pelvis2));

            if numel(validKneeLocs) >= 2
                %% Determine forward axis from pelvis motion
                rangeX = max(pelvis2.X) - min(pelvis2.X);
                rangeY = max(pelvis2.Y) - min(pelvis2.Y);

                if rangeX >= rangeY
                    forwardAxis = 'X';
                    pelvisForward = pelvis2.X;
                else
                    forwardAxis = 'Y';
                    pelvisForward = pelvis2.Y;
                end

                % Stride length from pelvis displacement between successive knee peaks
                strideLengths = abs(diff(pelvisForward(validKneeLocs)));

                % Optional cleanup: remove zero/near-zero or extreme outliers
                strideLengths = strideLengths(isfinite(strideLengths) & strideLengths > 0);

                if ~isempty(strideLengths)
                    medStride = median(strideLengths, 'omitnan');
                    madStride = median(abs(strideLengths - medStride), 'omitnan');

                    if isfinite(madStride) && madStride > 0
                        keep = abs(strideLengths - medStride) <= 3 * madStride;
                        strideLengths = strideLengths(keep);
                    end
                end

                if ~isempty(strideLengths)
                    allStrideLengths = [allStrideLengths; strideLengths(:)]; %#ok<AGROW>
                    usedGroups_Stride(end+1,1) = groupVal; %#ok<AGROW>

                    fprintf('  Stride data used. Forward axis: %s, stride lengths added: %d\n', ...
                        forwardAxis, numel(strideLengths));
                else
                    fprintf('  Stride data present, but no valid stride lengths remained after cleanup.\n');
                end
            else
                fprintf('  Not enough valid knee peaks aligned with pelvis for stride metric.\n');
            end
        else
            fprintf('  Pelvis present, but matched lower-body arrays were not available for stride metric.\n');
        end
    else
        if isempty(pelvis)
            fprintf('  Missing pelvis -> skipped for stride metric.\n');
        else
            fprintf('  Not enough knee peaks -> skipped for stride metric.\n');
        end
    end

    fprintf('\n');

    % Clear trial-local arrays that might otherwise persist
    clear rShank2 rThigh2
end

%% Final overall results
overallAvgStrideLength = mean(allStrideLengths, 'omitnan');
overallAvgPeakShank    = mean(allShankPeaks, 'omitnan');
overallAvgPeakKnee     = mean(allKneePeaks, 'omitnan');

resultsTable = table( ...
    overallAvgStrideLength, ...
    overallAvgPeakShank, ...
    overallAvgPeakKnee, ...
    numel(allStrideLengths), ...
    numel(allShankPeaks), ...
    numel(allKneePeaks), ...
    'VariableNames', { ...
    'OverallAvgStrideLength', ...
    'OverallAvgPeakShankAngle_deg', ...
    'OverallAvgPeakTrueKneeAngle_deg', ...
    'NumStrideLengthsUsed', ...
    'NumShankPeaksUsed', ...
    'NumKneePeaksUsed'});

disp('========================================');
disp('OVERALL DATASET RESULTS');
disp(resultsTable);

disp('Groups used for knee/shank metrics:');
disp(unique(usedGroups_KneeShank));

disp('Groups used for stride metric:');
disp(unique(usedGroups_Stride));

fprintf('\nNo CSV was saved.\n');

%% ============================
%% Local helper functions
%% ============================
function tf = matchesRightSegment(segNames, baseName)
    segNames = lower(string(segNames));

    hasBase = contains(segNames, lower(baseName));
    hasRight = contains(segNames, "r_") | ...
               contains(segNames, "right") | ...
               startsWith(segNames, "r") | ...
               contains(segNames, " r");

    tf = hasBase & hasRight;
end