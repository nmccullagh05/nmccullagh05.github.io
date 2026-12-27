clc
clear
close all

projDir = fileparts(fileparts(mfilename("fullpath"))); % the project folder (one level up from Scripts), so this runs on any computer

load(fullfile(projDir, "Data", "split.mat"), "imds", "imdsTrain", "imdsVal", "imdsTest")

inputSize = [224 224 3];
augimds      = augmentedImageDatastore(inputSize, imds);
augimdsTrain = augmentedImageDatastore(inputSize, imdsTrain);
augimdsVal   = augmentedImageDatastore(inputSize, imdsVal);
augimdsTest  = augmentedImageDatastore(inputSize, imdsTest);

classes = categories(imds.Labels);

options = trainingOptions("sgdm", ...
    InitialLearnRate=1e-4, ...
    MiniBatchSize=16, ...
    MaxEpochs=10, ...
    Plots="training-progress", ...
    Verbose=false, ...
    Metrics="accuracy", ...
    ValidationData=augimdsVal, ...
    ValidationPatience=5);

%% Part 10a: Repeat Parts 3-7 with ResNet50
% Parts 10a and 10b repeat the steps from Project3_P2 to Project3_P4 (train, test, features, PCA) with ResNet50 instead of ResNet18.
rng(0)
net = imagePretrainedNetwork("resnet50", NumClasses=numel(classes));

[stormNet, info] = trainnet(augimdsTrain, net, "crossentropy", options);
save(fullfile(projDir, "Data", "ResNet50.mat"), "stormNet", "info");

accTrain = testnet(stormNet, augimdsTrain, "accuracy");
accVal   = testnet(stormNet, augimdsVal, "accuracy");
accTest  = testnet(stormNet, augimdsTest, "accuracy");
save(fullfile(projDir, "Data", "ResNet50.mat"), "accTrain", "accVal", "accTest", "-append")

scores = minibatchpredict(stormNet, augimdsTest);
preds = scores2label(scores, classes);  

figure
cc = confusionchart(imdsTest.Labels, preds);
cc.ColumnSummary = "column-normalized";
cc.RowSummary = "row-normalized";
exportgraphics(gcf, fullfile(projDir, "Figures", "ResNet50 confusion matrix.png"))

labels = imds.Labels;

features = minibatchpredict(stormNet, augimds, Outputs="avg_pool"); % ResNet50's version of pool5, 2048 features per image
features = squeeze(features)';
features = double(features);
size(features)
save(fullfile(projDir, "Data", "features50.mat"), "features", "labels")

[coeff, score, latent, ~, explained] = pca(features);
cumVar = cumsum(explained);

figure
plot(cumVar)
xlabel("Number of principal components")
ylabel("Cumulative variance explained (%)")
title("PCA cumulative variance, ResNet50 avg\_pool features")
exportgraphics(gcf, fullfile(projDir, "Figures", "Q5 ResNet50 cumulative variance.png"))

pc70 = find(cumVar >= 70, 1);
pc90 = find(cumVar >= 90, 1);
pc95 = find(cumVar >= 95, 1);
PC_table = table(pc70, pc90, pc95)

figure
gscatter(score(:, 1), score(:, 2), labels)
xlabel("PC1 (" + round(explained(1),1) + "%)")
ylabel("PC2 (" + round(explained(2),1) + "%)")
title("Q5 ResNet50 PCA by storm type")
exportgraphics(gcf, fullfile(projDir, "Figures", "Q5 ResNet50 PCA by storm type.png"))

%% Part 10b: Compare ResNet18 vs ResNet50
r18 = load(fullfile(projDir, "Data", "ResNet18.mat"), "accTrain", "accVal", "accTest");
Model = ["ResNet18 (batch 32)"; "ResNet50 (batch 16)"];
Train = [r18.accTrain; accTrain];
Val   = [r18.accVal; accVal];
Test  = [r18.accTest; accTest];

accTable = table(Model, Train, Val, Test)
writetable(accTable, fullfile(projDir, "Figures", "Q5 accuracy table.csv")) % saves the table as a .csv file

%% Part 11a: Train ResNet18 with 4 seeds (0, 1, 2, 3)
seeds = [0 1 2 3];

for i = 1:length(seeds)
    rng(seeds(i))

    net = imagePretrainedNetwork("resnet18", NumClasses=numel(classes));
    [seedNet, seedInfo] = trainnet(augimdsTrain, net, "crossentropy", options);
  
    seedTrain(i) = testnet(seedNet, augimdsTrain, "accuracy");
    seedVal(i)   = testnet(seedNet, augimdsVal,   "accuracy");
    seedTest(i)  = testnet(seedNet, augimdsTest,  "accuracy");

    f = minibatchpredict(seedNet, augimds, Outputs="pool5");
    f = double(squeeze(f)');
    [~, s] = pca(f);
    seedScores{i} = s(:, 1:2);

    save(fullfile(projDir, "Data", "seeds.mat"), "seeds", "seedTrain", "seedVal", "seedTest", "seedScores")

end

%% Part 11b: Table of train / val / test accuracy per seed
Seed = seeds';
SeedTrain = seedTrain';
SeedVal = seedVal';
SeedTest = seedTest';
seedTable = table(Seed, SeedTrain, SeedVal, SeedTest);
writetable(seedTable, fullfile(projDir, "Figures", "Q5 seed accuracy table.csv"))

%% Part 11c: Stability metric
for i = 2:4
    dSeed(i-1) = procrustes(seedScores{1}, seedScores{i}); % lines up the second map with the first and returns the leftover distance
end

rng(0)
dRandom = procrustes(seedScores{1}, seedScores{1}(randperm(2271), :)); % random reordering of 1 to N

f18 = load(fullfile(projDir, "Data", "features.mat"), "features");
[~, s18] = pca(double(f18.features));
dArch = procrustes(s18(:, 1:2), score(:, 1:2));

save(fullfile(projDir, "Data", "seeds.mat"), "dSeed", "dRandom", "dArch", "-append")

%% Part 11d: PCA plots across seeds
figure
tiledlayout(2, 2) % grid of plots
for i = 1:4
    nexttile % moves to the next plot in the grid
    gscatter(seedScores{i}(:, 1), seedScores{i}(:, 2), labels)
    if i > 1
        legend off
    end
    title("Seed " + seeds(i))
    xlabel("PC1")
    ylabel("PC2")
end
exportgraphics(gcf, fullfile(projDir, "Figures", "Q5 PCA by seed.png"))