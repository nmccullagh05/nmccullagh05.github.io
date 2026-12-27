clc
clear
close all
projDir = fileparts(fileparts(mfilename("fullpath"))); % the project folder (one level up from Scripts), so this runs on any computer
sevirDir = fullfile(projDir, "SEVIR data"); % put CATALOG.csv and the SEVIR .h5 files here (registry.opendata.aws/sevir)

%% Part 1b: Read the catalog
opts = detectImportOptions(fullfile(sevirDir, "CATALOG.csv")); % readtable's column guesses, as an object
opts = setvartype(opts, "event_type", "string"); % overrule the guess for event_type
catalog = readtable(fullfile(sevirDir, "CATALOG.csv"), opts);

%% Part 1c: Keep only the four storm types, 2018-2019, IR107 and VIL rows
selectedClasses = ["Flash Flood","Hail","Thunderstorm Wind","Tornado"];
isEvent = ismember(catalog.event_type, selectedClasses);
    
isYear = contains(catalog.file_name, "2018") | contains(catalog.file_name, "2019"); % contains checks for just a piece, like the year.

ir = catalog(isEvent & isYear & catalog.img_type == "ir107", :);
vil = catalog(isEvent & isYear & catalog.img_type == "vil", :);

%% Part 1d: Match each event's IR107 row to its VIL row by event ID
data = innerjoin(ir, vil, Keys="id");
data = data(:, ["id","event_type_ir","file_name_ir","file_index_ir", "file_name_vil","file_index_vil"]);
data =rmmissing(data);

data.event_type_ir = categorical(data.event_type_ir, selectedClasses);
summary(data.event_type_ir)

%% Part 1e: Look inside one .h5 file before reading it
h5disp(fullfile(sevirDir, "SEVIR_IR107_STORMEVENTS_2018_0101_0630.h5"))
h5disp(fullfile(sevirDir, "SEVIR_VIL_STORMEVENTS_2018_0101_0630.h5"))

%% Part 1i: Save the images into StormData\<class> folders
outDir = fullfile(projDir, "Data", "StormData"); % folder the images are saved to
mkdir(fullfile(outDir, "FlashFlood"))
mkdir(fullfile(outDir, "Hail"))
mkdir(fullfile(outDir, "ThunderstormWind"))
mkdir(fullfile(outDir, "Tornado"))

for i = 1:height(data)
%% Part 1f: Read frame 25 of one event from IR107 and from VIL
[~, name, ext] = fileparts(data.file_name_ir{i}); % splits the path into folder, name and extension
fileIR = fullfile(sevirDir, [name ext]);
k_IR = data.file_index_ir(i) + 1;
IRstart = [ 25  1  1  k_IR ];
IRcount = [ 1  192  192  1 ];
IRraw = h5read(fileIR, "/ir107", IRstart, IRcount); % reads only the block of the dataset set by start and count
IRimg = squeeze(IRraw); % drops the dimensions of size 1

[~, name, ext] = fileparts(data.file_name_vil{i});
fileVIL = fullfile(sevirDir, [name ext]);
k_VIL = data.file_index_vil(i) + 1;
VILstart = [ 25  1  1  k_VIL ];
VILcount = [ 1  384  384  1 ];
VILraw = h5read(fileVIL, "/vil", VILstart, VILcount);
VILimg = squeeze(VILraw);

%% Part 1g: Make both images the same size
VILimg = imresize(VILimg, [192 192]);

%% Part 1h: Build the 3-channel composite (IR107, VIL, average)
IRimg = rescale(IRimg); % Scale each to the same 0-1 range first so the channels are comparable
VILimg = rescale(VILimg);

AVGimg = (IRimg + VILimg)/2; 
composite = cat(3, IRimg, VILimg, AVGimg); % stacks the three images into one 3-layer image, like RGB

folder = strrep(string(data.event_type_ir(i)), " ", ""); % removes the spaces so the name matches the folder
fname = sprintf("%06d.png", i);
imwrite(composite, fullfile(outDir, folder, fname));

end

%% Part 1j: Save the metadata table
data.frame = repmat(25, height(data), 1);
imgFolder = strrep(string(data.event_type_ir), " ", "");
imgName = compose("%06d.png", (1:height(data))'); % like sprintf, but makes every file name at once
data.image_file = imgFolder + "\" + imgName;
writetable(data, fullfile(outDir, "..", "metadata.csv")); % One row per image: file name, event id, storm type, frame number, IR107 file, VIL file,

%% Part 1k: Check a sample image from each class
r = find(data.event_type_ir == "Hail", 1); % first Hail row
img = imread(fullfile(outDir, data.image_file(r)));
figure, imshow(img), title("Hail")