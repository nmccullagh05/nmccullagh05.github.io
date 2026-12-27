clc
clear
close all

projDir = fileparts(fileparts(mfilename("fullpath"))); % the project folder (one level up from Scripts), so this runs on any computer
outDir = fullfile(projDir, "Data", "StormData"); % the images saved by Project3_P1

load(fullfile(projDir, "Data", "features.mat"), "features", "labels")
features = double(features);

data = readtable(fullfile(projDir, "Data", "metadata.csv"), Delimiter=",");
load(fullfile(projDir, "Data", "ResNet18.mat"), "stormNet")

%% Part 5a: PCA and cumulative variance (Question 2)
[coeff, score, latent, ~, explained] = pca(features); % coeff = PC directions, score = each storm's coordinates, explained = % variance per PC
cumVar = cumsum(explained); % running total

figure
plot(cumVar)
xlabel("Number of principal components")
ylabel("Cumulative variance explained (%)")
title("PCA cumulative variance, ResNet18 pool5 features")
exportgraphics(gcf, fullfile(projDir, "Figures", "Q2 cumulative variance.png"))

%% Part 5b: PCs needed for 70 / 90 / 95%
% The first PC where the cumulative variance reaches each target.
pc70 = find(cumVar >= 70, 1);
pc90 = find(cumVar >= 90, 1);
pc95 = find(cumVar >= 95, 1);
PC_table = table(pc70, pc90, pc95)

%% Part 5c: PC1 vs PC2 colored by storm type (Question 1)
figure
gscatter(score(:, 1), score(:, 2), labels)
xlabel("PC1 (" + round(explained(1),1) + "%)")
ylabel("PC2 (" + round(explained(2),1) + "%)")
title("Q1 PCA by storm type")
exportgraphics(gcf, fullfile(projDir, "Figures", "Q1 PCA by storm type.png"))

%% Part 6: t-SNE colored by storm type (Question 1)
featuresZ = zscore(features); % rescales each feature to mean 0 and standard deviation 1
rng(0)
Y = tsne(featuresZ, NumDimensions=2, Perplexity=30); % squashes the features to 2-D, keeping similar storms next to each other

figure
gscatter(Y(:, 1), Y(:, 2), labels)
xlabel("t-SNE 1")
ylabel("t-SNE 2")
title("Q1 tSNE by storm type")
exportgraphics(gcf, fullfile(projDir, "Figures", "Q1 tSNE by storm type.png"))

%% Part 7a: K-means with 4 clusters, 10 replicates (Question 3)
rng(0)
idx = kmeans(features, 4, Replicates=10); % sorts the storms into 4 groups by distance in feature space, best of 10 runs

%% Part 7b: PCA plot colored by cluster
figure
gscatter(score(:, 1), score(:, 2), idx)
xlabel("PC1 (" + round(explained(1),1) + "%)")
ylabel("PC2 (" + round(explained(2),1) + "%)")
title("Q3 PCA by cluster")
exportgraphics(gcf, fullfile(projDir, "Figures", "Q3 PCA by cluster.png"))

%% Part 7c: Heatmap of storm type vs cluster
T = table(labels, idx);
figure
heatmap(T, "idx", "labels"); % counts the storms for each cluster and label pair
title("Q3 cluster vs storm type")
xlabel("Cluster")
ylabel("Storm type")
exportgraphics(gcf, fullfile(projDir, "Figures", "Q3 cluster vs storm type.png"))

%% Part 8a: One storm, all 49 frames (Question 4)
% Picks one event from metadata table. Reads all 49 frames of IR107 and VIL
[~, name, ext] = fileparts(data.file_name_ir{1});
fileIR = fullfile(projDir, "SEVIR data", [name ext]);
k_IR = data.file_index_ir(1) + 1;
IRstart = [ 1  1  1  k_IR ];
IRcount = [ 49  192  192  1 ];
IRall = h5read(fileIR, "/ir107", IRstart, IRcount);

[~, name, ext] = fileparts(data.file_name_vil{1});
fileVIL = fullfile(projDir, "SEVIR data", [name ext]);
k_VIL = data.file_index_vil(1) + 1;
VILstart = [ 1  1  1  k_VIL ];
VILcount = [ 49  384  384  1 ];
VILall = h5read(fileVIL, "/vil", VILstart, VILcount);

frames = zeros(224, 224, 3, 49, "uint8");
for f = 1:49
    IRimg  = squeeze(IRall(f, :, :));
    VILimg = squeeze(VILall(f, :, :));
    VILimg = imresize(VILimg, [192 192]);

    IRimg  = rescale(IRimg);
    VILimg = rescale(VILimg);
    AVGimg = (IRimg + VILimg) / 2;
    composite = cat(3, IRimg, VILimg, AVGimg);

    composite = imresize(composite, [224 224]);
    frames(:, :, :, f) = im2uint8(composite); % converts 0-1 values to 0-255 integers, like the saved PNGs
end

figure
montage(frames)
title("Event " + data.id{1} + " (" + data.event_type_ir{1} + "): 49 frames, 5 min apart")
exportgraphics(gcf, fullfile(projDir, "Figures", "Q4 storm frames.png"))

%% Part 8b: Features for the 49 frames and project into the SAME PCA
eventFeatures = minibatchpredict(stormNet, frames, Outputs="pool5");
eventFeatures = double(squeeze(eventFeatures)');
eventScores = (eventFeatures - mean(features)) * coeff; % places the frames on the existing PCA map (same mean and directions)

%% Part 8c: Trajectory plot
figure
gscatter(score(:, 1), score(:, 2), labels)
hold on
plot(eventScores(:,1), eventScores(:,2), "-o")
plot(eventScores(1,1), eventScores(1,2), "g^", MarkerSize=10)
plot(eventScores(49,1), eventScores(49,2), "rs", MarkerSize=10)
hold off
xlim([-6 1])
ylim([-7 0])
legend("FlashFlood", "Hail", "ThunderstormWind", "Tornado", "Event S727819 (frames 1-49)", "Frame 1", "Frame 49", Location="eastoutside")
xlabel("PC1 (" + round(explained(1),1) + "%)")
ylabel("PC2 (" + round(explained(2),1) + "%)")
title("Q4 Hail event S727819 49-frame PCA trajectory")
exportgraphics(gcf, fullfile(projDir, "Figures", "Q4 trajectory zoomed.png"))