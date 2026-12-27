clc
clear
close all

projDir = fileparts(fileparts(mfilename("fullpath"))); % the project folder (one level up from Scripts), so this runs on any computer
outDir = fullfile(projDir, "Data", "StormData"); % the images saved by Project3_P1

%% Part 2a: Image datastore with folder names as labels
imds = imageDatastore(outDir, IncludeSubfolders=true, LabelSource="foldernames");
countEachLabel(imds) % number of images in each label

%% Part 2b: One sample image per storm type (Question 1 figure)
idx = [find(imds.Labels == "FlashFlood", 1), ...
       find(imds.Labels == "Hail", 1), ...
       find(imds.Labels == "ThunderstormWind", 1), ...
       find(imds.Labels == "Tornado", 1)];

figure
montage(imds.Files(idx))
title("Flash Flood | Hail | Thunderstorm Wind | Tornado")
exportgraphics(gcf, fullfile(projDir, "Figures", "Q1 sample images.png")) % saves the current figure as an image file

%% Part 2c: Split 80 / 10 / 10 (train / validation / test)
rng(0)
[imdsTrain, imdsVal, imdsTest] = splitEachLabel(imds, 0.8, 0.1, "randomized");
save(fullfile(projDir, "Data", "split.mat"), "imds", "imdsTrain", "imdsVal", "imdsTest")
countEachLabel(imdsTrain)
countEachLabel(imdsVal)
countEachLabel(imdsTest)

%% Part 2d: Resize to 224 x 224 x 3 for ResNet
inputSize = [224 224 3];
augimds = augmentedImageDatastore(inputSize, imds);
augimdsTrain = augmentedImageDatastore(inputSize, imdsTrain);
augimdsVal = augmentedImageDatastore(inputSize, imdsVal);
augimdsTest = augmentedImageDatastore(inputSize, imdsTest);

%% Part 3a: Load pretrained ResNet18 with 4 output classes
classes = categories(imds.Labels);
net = imagePretrainedNetwork("resnet18", NumClasses=numel(classes));

%% Part 3b: Training options
options = trainingOptions("sgdm", ...
    InitialLearnRate=1e-4, ...
    MiniBatchSize=32, ...
    MaxEpochs=10, ...
    Plots="training-progress", ...
    Verbose=false, ...
    Metrics="accuracy", ...
    ValidationData=augimdsVal, ...
    ValidationPatience=5);

%% Part 3c: Train
[stormNet, info] = trainnet(augimdsTrain, net, "crossentropy", options);
save(fullfile(projDir, "Data", "ResNet18.mat"), "stormNet", "info");

%% Part 3d: Evaluate: train, validation and test accuracy + confusion matrix
accTrain = testnet(stormNet, augimdsTrain, "accuracy");
accVal   = testnet(stormNet, augimdsVal,   "accuracy");
accTest  = testnet(stormNet, augimdsTest,  "accuracy");
save(fullfile(projDir, "Data", "ResNet18.mat"), "accTrain", "accVal", "accTest", "-append")

scores = minibatchpredict(stormNet, augimdsTest);
preds = scores2label(scores, classes);  

figure;
cc = confusionchart(imdsTest.Labels, preds);
cc.ColumnSummary = "column-normalized";
cc.RowSummary = "row-normalized";
exportgraphics(gcf, fullfile(projDir, "Figures", "ResNet18 confusion matrix.png"))