clc
clear
close all

projDir = fileparts(fileparts(mfilename("fullpath"))); % the project folder (one level up from Scripts), so this runs on any computer
outDir = fullfile(projDir, "Data", "StormData"); % the images saved by Project3_P1

load(fullfile(projDir, "Data", "split.mat"), "imds")
load(fullfile(projDir, "Data", "ResNet18.mat"), "stormNet")

%% Part 4: Extract the 512 pool5 features for ALL images
inputSize = [224 224 3];
augimds = augmentedImageDatastore(inputSize, imds);
labels = imds.Labels;

features = minibatchpredict(stormNet, augimds, Outputs="pool5");
features = squeeze(features)'; % the ' flips it to one row per image
size(features)

save(fullfile(projDir, "Data", "features.mat"), "features", "labels")
