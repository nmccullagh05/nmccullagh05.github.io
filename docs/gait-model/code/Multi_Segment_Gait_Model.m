% Full-Body Human Walking Model
% Baseline vs varied gait
% Updated to output comparable summary measurements

clear; clc; close all;

%% PARAMETERS
height = 1.70;        % body height (m), example value: change to yours
m_body = 70;          % body mass (kg), example value: change to yours

% Adjustable added masses (kg)
vm_ankle = 0;    % affects leg swing
vm_wrist = 5.669905;       % affects arm swing
vm_chest = 0;       % affects torso/pelvis motion

%% Segment lengths
% Set proportional to average male body segment lengths relative to input height
L_thigh    = 0.245 * height;
L_shank    = 0.246 * height;
L_foot     = 0.152 * height;
L_torso    = 0.288 * height;
L_upperarm = 0.186 * height;
L_forearm  = 0.146 * height;

%% BIOMECHANICAL MODELING NOTES
% Inverted Pendulum Model:
%   F_GRF ≈ m*g + (m*v^2)/L
%   m = body + added mass
%   v = walking velocity
%   L = leg length
%
% Multi-Segment Rigid Body Model:
%   sum(tau) = I*a
%   I = sum(m*r^2)
%   xCOM = sum(m_i*x_i) / sum(m_i)
%
% Each limb is treated as a rigid segment and added mass changes
% the amplitudes of joint angle trajectories.

%% TIME
T_cycle = 1.2;   % seconds per gait cycle
t_total = 2.4;   % show 2 cycles
n = 500;
t = linspace(0, t_total, n);

% Sets the gait phase for left leg as standard
gaitPhaseL = mod(t, T_cycle) / T_cycle;

% Sets right leg half cycle out of phase
gaitPhaseR = mod(t + T_cycle/2, T_cycle) / T_cycle;

%% LOAD EFFECT SCALING
% Mass loads farther from the COM should have a greater effect on gait
leg_scale   = max(0.70, 1 - 0.55*(vm_ankle/m_body) - 0.10*(vm_chest/m_body));
arm_scale   = max(0.45, 1 - 0.90*(vm_wrist/m_body) - 0.10*(vm_chest/m_body));
torso_scale = max(0.75, 1 - 0.25*(vm_chest/m_body));
step_scale  = max(0.75, 1 - 0.35*(vm_ankle/m_body) - 0.15*(vm_chest/m_body));

%% PELVIS MOTION
% Pelvis oscillates vertically while progressing forward
v_walk = 1.25 * step_scale;
pelvis_x = v_walk * t;
pelvis_x_base = 1.25 * t;   % baseline walker keeps the unloaded step length
pelvis_y = 0.53*height + 0.018*height*sin(4*pi*t/T_cycle)*torso_scale;

% Small trunk lean
trunk_angle_base = 0.04*sin(2*pi*t/T_cycle);
trunk_angle_load = trunk_angle_base * (1 + 0.4*(vm_chest/m_body));

%% JOINT ANGLE TRAJECTORIES
% Hand-tuned gait-cycle curves
[hipL_base, kneeL_base, ankleL_base] = gait_angles(gaitPhaseL);
[hipR_base, kneeR_base, ankleR_base] = gait_angles(gaitPhaseR);

hipL_load   = hipL_base   * leg_scale;
hipR_load   = hipR_base   * leg_scale;
kneeL_load  = kneeL_base  * leg_scale;
kneeR_load  = kneeR_base  * leg_scale;
ankleL_load = ankleL_base * leg_scale;
ankleR_load = ankleR_base * leg_scale;

%% ARM MOTION
% Left arm swings with right leg, right arm with left leg
% Angles are defined relative to a vertical hanging arm
shoulderL_base = deg2rad(18) * sin(2*pi*t/T_cycle + pi);
shoulderR_base = deg2rad(18) * sin(2*pi*t/T_cycle);

% Elbow stays slightly flexed and bends a bit more during forward swing
elbowL_base = deg2rad(25) + deg2rad(10) * (sin(2*pi*t/T_cycle + pi/2) + 1)/2;
elbowR_base = deg2rad(25) + deg2rad(10) * (sin(2*pi*t/T_cycle + pi/2 + pi) + 1)/2;

shoulderL_load = shoulderL_base * arm_scale;
shoulderR_load = shoulderR_base * arm_scale;

% Elbow bend usually changes less than shoulder swing
elbowL_load = elbowL_base;
elbowR_load = elbowR_base;

%% BUILD BODY POSITIONS
[Xb, Yb, COMb] = build_body( ...
    pelvis_x_base, pelvis_y, trunk_angle_base, ...
    hipL_base, kneeL_base, ankleL_base, ...
    hipR_base, kneeR_base, ankleR_base, ...
    shoulderL_base, elbowL_base, shoulderR_base, elbowR_base, ...
    L_thigh, L_shank, L_foot, L_torso, L_upperarm, L_forearm);

[Xl, Yl, COMl] = build_body( ...
    pelvis_x, pelvis_y, trunk_angle_load, ...
    hipL_load, kneeL_load, ankleL_load, ...
    hipR_load, kneeR_load, ankleR_load, ...
    shoulderL_load, elbowL_load, shoulderR_load, elbowR_load, ...
    L_thigh, L_shank, L_foot, L_torso, L_upperarm, L_forearm);

%% COMPARABLE GAIT MEASUREMENTS
baselineMetrics = compute_gait_metrics(Xb, Yb, height, gaitPhaseL, gaitPhaseR);
loadedMetrics   = compute_gait_metrics(Xl, Yl, height, gaitPhaseL, gaitPhaseR);

% Percent differences from baseline
pctDiff_StrideNorm = 100 * ...
    (loadedMetrics.NormalizedStrideLengthToHeight - baselineMetrics.NormalizedStrideLengthToHeight) ...
    / baselineMetrics.NormalizedStrideLengthToHeight;

pctDiff_Shank = 100 * ...
    (loadedMetrics.OverallAvgPeakShankAngle_deg - baselineMetrics.OverallAvgPeakShankAngle_deg) ...
    / baselineMetrics.OverallAvgPeakShankAngle_deg;

pctDiff_Knee = 100 * ...
    (loadedMetrics.OverallAvgPeakTrueKneeAngle_deg - baselineMetrics.OverallAvgPeakTrueKneeAngle_deg) ...
    / baselineMetrics.OverallAvgPeakTrueKneeAngle_deg;

%% DISPLAY RESULTS
fprintf('\n================ COMPARABLE MODEL RESULTS ================\n');
fprintf('OverallAvgStrideLength\n');
fprintf('  Baseline: %.3f\n', baselineMetrics.OverallAvgStrideLength);
fprintf('  Weighted: %.3f\n\n', loadedMetrics.OverallAvgStrideLength);

fprintf('Normalized stride length to height\n');
fprintf('  Baseline: %.3f\n', baselineMetrics.NormalizedStrideLengthToHeight);
fprintf('  Weighted: %.3f\n', loadedMetrics.NormalizedStrideLengthToHeight);
fprintf('  %% From baseline: %.2f%%\n\n', pctDiff_StrideNorm);

fprintf('OverallAvgPeakShankAngle_deg\n');
fprintf('  Baseline: %.3f\n', baselineMetrics.OverallAvgPeakShankAngle_deg);
fprintf('  Weighted: %.3f\n', loadedMetrics.OverallAvgPeakShankAngle_deg);
fprintf('  %% From baseline: %.2f%%\n\n', pctDiff_Shank);

fprintf('OverallAvgPeakTrueKneeAngle_deg\n');
fprintf('  Baseline: %.3f\n', baselineMetrics.OverallAvgPeakTrueKneeAngle_deg);
fprintf('  Weighted: %.3f\n', loadedMetrics.OverallAvgPeakTrueKneeAngle_deg);
fprintf('  %% From baseline: %.2f%%\n\n', pctDiff_Knee);

fprintf('NumStrideLengthsUsed\n');
fprintf('  Baseline: %.1f\n', baselineMetrics.NumStrideLengthsUsed);
fprintf('  Weighted: %.1f\n\n', loadedMetrics.NumStrideLengthsUsed);

fprintf('NumShankPeaksUsed\n');
fprintf('  Baseline: %.1f\n', baselineMetrics.NumShankPeaksUsed);
fprintf('  Weighted: %.1f\n\n', loadedMetrics.NumShankPeaksUsed);

fprintf('NumKneePeaksUsed\n');
fprintf('  Baseline: %.1f\n', baselineMetrics.NumKneePeaksUsed);
fprintf('  Weighted: %.1f\n', loadedMetrics.NumKneePeaksUsed);
fprintf('=========================================================\n');

%% OPTIONAL SUMMARY TABLE
ResultsTable = table( ...
    [baselineMetrics.OverallAvgStrideLength; ...
     baselineMetrics.NormalizedStrideLengthToHeight; ...
     baselineMetrics.OverallAvgPeakShankAngle_deg; ...
     baselineMetrics.OverallAvgPeakTrueKneeAngle_deg], ...
    [loadedMetrics.OverallAvgStrideLength; ...
     loadedMetrics.NormalizedStrideLengthToHeight; ...
     loadedMetrics.OverallAvgPeakShankAngle_deg; ...
     loadedMetrics.OverallAvgPeakTrueKneeAngle_deg], ...
    'VariableNames', {'Baseline','Weighted'}, ...
    'RowNames', { ...
        'OverallAvgStrideLength', ...
        'NormalizedStrideLengthToHeight', ...
        'OverallAvgPeakShankAngle_deg', ...
        'OverallAvgPeakTrueKneeAngle_deg'});

disp(ResultsTable)

%% ANIMATION
figure('Position', [150 100 1200 500]);

xmin = min([Xb(:); Xl(:)]) - 0.4;
xmax = max([Xb(:); Xl(:)]) + 0.4;

for i = 1:4:n
    clf;

    % baseline
    plot_body(Xb(i, :), Yb(i, :), 'b', 3); hold on;
    plot(COMb(i, 1), COMb(i, 2), 'bo', 'MarkerFaceColor', 'b', 'MarkerSize', 6);

    % loaded
    plot_body(Xl(i, :), Yl(i, :), 'r', 2.5);
    plot(COMl(i, 1), COMl(i, 2), 'ro', 'MarkerFaceColor', 'r', 'MarkerSize', 6);

    plot([xmin xmax], [0 0], 'k', 'LineWidth', 2);

    axis equal;
    axis([pelvis_x(i)-0.9 pelvis_x(i)+0.9 0 1.05*height]);
    title('Blue = Baseline   |   Red = Weighted');
    drawnow;
end

%% LOCAL FUNCTIONS
function [hip, knee, ankle] = gait_angles(p)
    % Human-like sagittal gait curves
    % Output in radians

    hip   = zeros(size(p));
    knee  = zeros(size(p));
    ankle = zeros(size(p));

    for i = 1:numel(p)
        s = p(i);

        % HIP: starts flexed, extends through stance, flexes through swing
        if s < 0.5
            hip(i) = deg2rad(25 - 35*(s/0.5));
        else
            hip(i) = deg2rad(-10 + 35*((s-0.5)/0.5));
        end

        % KNEE: small flex in stance, larger flex in swing
        if s < 0.15
            knee(i) = deg2rad(5 + 10*(s/0.15));
        elseif s < 0.5
            knee(i) = deg2rad(15 - 10*((s-0.15)/0.35));
        elseif s < 0.75
            knee(i) = deg2rad(5 + 55*((s-0.5)/0.25));
        else
            knee(i) = deg2rad(60 - 55*((s-0.75)/0.25));
        end

        % ANKLE: slight flex after contact, dorsiflexion in stance,
        % off-the-ground plantarflexion, then dorsiflexion in swing
        if s < 0.1
            ankle(i) = deg2rad(-5 - 5*(s/0.1));
        elseif s < 0.5
            ankle(i) = deg2rad(-10 + 20*((s-0.1)/0.4));
        elseif s < 0.65
            ankle(i) = deg2rad(10 - 25*((s-0.5)/0.15));
        else
            ankle(i) = deg2rad(-15 + 15*((s-0.65)/0.35));
        end
    end
end

function [X, Y, COM] = build_body( ...
    pelvis_x, pelvis_y, trunk_angle, ...
    hipL, kneeL, ankleL, hipR, kneeR, ankleR, ...
    shoulderL, elbowL, shoulderR, elbowR, ...
    L_thigh, L_shank, L_foot, L_torso, L_upperarm, L_forearm)

    n = numel(pelvis_x);

    X = zeros(n, 12);
    Y = zeros(n, 12);
    COM = zeros(n, 2);

    % segment mass weights for COM
    w = [0.10 0.0465 0.0145 0.10 0.0465 0.0145 0.50 0.028 0.016 0.028 0.016];

    for i = 1:n
        % hip / pelvis
        hx = pelvis_x(i);
        hy = pelvis_y(i);

        % torso / shoulder
        sx = hx + L_torso*sin(trunk_angle(i));
        sy = hy + L_torso*cos(trunk_angle(i));

        % LEFT LEG
        theta_thigh_L = hipL(i);
        theta_shank_L = hipL(i) - kneeL(i);
        theta_foot_L  = theta_shank_L + ankleL(i);

        kLx = hx + L_thigh*sin(theta_thigh_L);
        kLy = hy - L_thigh*cos(theta_thigh_L);

        aLx = kLx + L_shank*sin(theta_shank_L);
        aLy = kLy - L_shank*cos(theta_shank_L);

        toeLx = aLx + L_foot*cos(theta_foot_L);
        toeLy = max(0, aLy + L_foot*sin(theta_foot_L));

        % RIGHT LEG
        theta_thigh_R = hipR(i);
        theta_shank_R = hipR(i) - kneeR(i);
        theta_foot_R  = theta_shank_R + ankleR(i);

        kRx = hx + L_thigh*sin(theta_thigh_R);
        kRy = hy - L_thigh*cos(theta_thigh_R);

        aRx = kRx + L_shank*sin(theta_shank_R);
        aRy = kRy - L_shank*cos(theta_shank_R);

        toeRx = aRx + L_foot*cos(theta_foot_R);
        toeRy = max(0, aRy + L_foot*sin(theta_foot_R));

        % LEFT ARM
        upperArmAngL = shoulderL(i);
        foreArmAngL  = upperArmAngL + elbowL(i);

        eLx = sx + L_upperarm*sin(upperArmAngL);
        eLy = sy - L_upperarm*cos(upperArmAngL);

        wLx = eLx + L_forearm*sin(foreArmAngL);
        wLy = eLy - L_forearm*cos(foreArmAngL);

        % RIGHT ARM
        upperArmAngR = shoulderR(i);
        foreArmAngR  = upperArmAngR + elbowR(i);

        eRx = sx + L_upperarm*sin(upperArmAngR);
        eRy = sy - L_upperarm*cos(upperArmAngR);

        wRx = eRx + L_forearm*sin(foreArmAngR);
        wRy = eRy - L_forearm*cos(foreArmAngR);

        X(i, :) = [hx, kLx, aLx, toeLx, kRx, aRx, toeRx, sx, eLx, wLx, eRx, wRx];
        Y(i, :) = [hy, kLy, aLy, toeLy, kRy, aRy, toeRy, sy, eLy, wLy, eRy, wRy];

        segCOMx = zeros(11, 1);
        segCOMy = zeros(11, 1);

        segCOMx(1) = mean([hx, kLx]);    segCOMy(1) = mean([hy, kLy]);
        segCOMx(2) = mean([kLx, aLx]);   segCOMy(2) = mean([kLy, aLy]);
        segCOMx(3) = mean([aLx, toeLx]); segCOMy(3) = mean([aLy, toeLy]);

        segCOMx(4) = mean([hx, kRx]);    segCOMy(4) = mean([hy, kRy]);
        segCOMx(5) = mean([kRx, aRx]);   segCOMy(5) = mean([kRy, aRy]);
        segCOMx(6) = mean([aRx, toeRx]); segCOMy(6) = mean([aRy, toeRy]);

        segCOMx(7) = mean([hx, sx]);     segCOMy(7) = mean([hy, sy]);

        segCOMx(8) = mean([sx, eLx]);    segCOMy(8) = mean([sy, eLy]);
        segCOMx(9) = mean([eLx, wLx]);   segCOMy(9) = mean([eLy, wLy]);

        segCOMx(10) = mean([sx, eRx]);   segCOMy(10) = mean([sy, eRy]);
        segCOMx(11) = mean([eRx, wRx]);  segCOMy(11) = mean([eRy, wRy]);

        % Multi-segment rigid-body COM equation
        COM(i, 1) = sum(w .* segCOMx') / sum(w);
        COM(i, 2) = sum(w .* segCOMy') / sum(w);
    end
end

function metrics = compute_gait_metrics(X, Y, height, gaitPhaseL, gaitPhaseR)
    % Point definitions:
    % 1 hip, 2 kneeL, 3 ankleL, 4 toeL,
    % 5 kneeR, 6 ankleR, 7 toeR,
    % 8 shoulder, 9 elbowL, 10 wristL, 11 elbowR, 12 wristR

    % -----------------------------
    % STRIDE LENGTH
    % -----------------------------
    % Approximate stride events from start of each gait cycle
    L_start_idx = find(diff(gaitPhaseL < 0.02) == 1) + 1;
    R_start_idx = find(diff(gaitPhaseR < 0.02) == 1) + 1;

    leftToeX  = X(:,4);
    rightToeX = X(:,7);

    leftStrideLengths  = diff(leftToeX(L_start_idx));
    rightStrideLengths = diff(rightToeX(R_start_idx));

    allStrideLengths = [leftStrideLengths(:); rightStrideLengths(:)];
    allStrideLengths = allStrideLengths(allStrideLengths > 0);

    metrics.OverallAvgStrideLength = mean(allStrideLengths, 'omitnan');
    metrics.NormalizedStrideLengthToHeight = metrics.OverallAvgStrideLength / height;
    metrics.NumStrideLengthsUsed = numel(allStrideLengths);

    % -----------------------------
    % SHANK ANGLE
    % -----------------------------
    % Acute shank tilt relative to vertical
    dxL = X(:,3) - X(:,2);
    dyL = Y(:,3) - Y(:,2);

    dxR = X(:,6) - X(:,5);
    dyR = Y(:,6) - Y(:,5);

    shankAngleL = atan2d(abs(dxL), abs(dyL));
    shankAngleR = atan2d(abs(dxR), abs(dyR));

    [pksL_shank, ~] = findpeaks(shankAngleL, 'MinPeakProminence', 2);
    [pksR_shank, ~] = findpeaks(shankAngleR, 'MinPeakProminence', 2);

    allShankPeaks = [pksL_shank(:); pksR_shank(:)];
    metrics.OverallAvgPeakShankAngle_deg = mean(allShankPeaks, 'omitnan');
    metrics.NumShankPeaksUsed = numel(allShankPeaks);

    % -----------------------------
    % TRUE KNEE ANGLE
    % -----------------------------
    % Included angle between thigh and shank
    n = size(X,1);
    kneeAngleL = zeros(n,1);
    kneeAngleR = zeros(n,1);

    for i = 1:n
        thighL = [X(i,2)-X(i,1), Y(i,2)-Y(i,1)];
        shankL = [X(i,3)-X(i,2), Y(i,3)-Y(i,2)];

        thighR = [X(i,5)-X(i,1), Y(i,5)-Y(i,1)];
        shankR = [X(i,6)-X(i,5), Y(i,6)-Y(i,5)];

        kneeAngleL(i) = vector_angle_deg(thighL, shankL);
        kneeAngleR(i) = vector_angle_deg(thighR, shankR);
    end

    [pksL_knee, ~] = findpeaks(kneeAngleL, 'MinPeakProminence', 2);
    [pksR_knee, ~] = findpeaks(kneeAngleR, 'MinPeakProminence', 2);

    allKneePeaks = [pksL_knee(:); pksR_knee(:)];
    metrics.OverallAvgPeakTrueKneeAngle_deg = mean(allKneePeaks, 'omitnan');
    metrics.NumKneePeaksUsed = numel(allKneePeaks);
end

function angDeg = vector_angle_deg(v1, v2)
    denom = norm(v1) * norm(v2);
    if denom < 1e-10
        angDeg = NaN;
        return
    end

    c = dot(v1, v2) / denom;
    c = max(-1, min(1, c));
    angDeg = rad2deg(acos(c));
end

function plot_body(X, Y, styleStr, lw)
    plot(X([1 2]), Y([1 2]), styleStr, 'LineWidth', lw); hold on;
    plot(X([2 3]), Y([2 3]), styleStr, 'LineWidth', lw);
    plot(X([3 4]), Y([3 4]), styleStr, 'LineWidth', lw);

    plot(X([1 5]), Y([1 5]), styleStr, 'LineWidth', lw);
    plot(X([5 6]), Y([5 6]), styleStr, 'LineWidth', lw);
    plot(X([6 7]), Y([6 7]), styleStr, 'LineWidth', lw);

    plot(X([1 8]), Y([1 8]), styleStr, 'LineWidth', lw);

    plot(X([8 9]), Y([8 9]), styleStr, 'LineWidth', lw);
    plot(X([9 10]), Y([9 10]), styleStr, 'LineWidth', lw);

    plot(X([8 11]), Y([8 11]), styleStr, 'LineWidth', lw);
    plot(X([11 12]), Y([11 12]), styleStr, 'LineWidth', lw);

    scatter(X, Y, 18, 'filled');
end