// Beyond engineering, Fun Mode: the cards are puzzle pieces lying on a conveyor belt.
// Scrolling the page runs the belt, so the pieces come in on the right and leave on the left. The strewn pieces
// can be moved and joined into one long puzzle, two rows high. A piece clicks onto a neighbor when it's let go
// close to its place. What this person has moved and joined is kept (localStorage "puzzle"). site.js opens the cards.
(function () {
  "use strict";
  var board = document.querySelector(".board");
  if (!board || !window.Pins) return;
  var html = document.documentElement, reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- The cut ----------
  // Made by "Cut the puzzle.py". Lengths are hundredths of a row's height; the finished puzzle is CUT.w long and 200 high.
  // ids: upper row, then lower row (the first CUT.top are the upper one). sides: every shared side as curves, and pair: the
  // two pieces it belongs to. loop: each piece's sides in order (minus = backwards). box: the part its picture and words can use.
  var CUT = {"key":"57a07c","w":1066.0,"ids":["rio","extinction","excavation","website","corvette","firepit","boats","eagle-scout","research","keyboard","appa","lessons","agents","snow","friendsgiving","belljar","dnc","backpacking"],"tone":"ybrybrybrrybrybryb","sides":[[106,0,101.6,15.5,102.6,29.4,102,39.2,98.3,39.5,95.9,38.6,92.8,36.4,86.5,32,73.6,33.5,73.1,41.6,72.6,49.6,85.1,53,92,49.6,95.3,47.8,97.8,47.3,101.4,48,100.6,60.5,98.4,78,99.6,98.1],[206.3,0,209.7,10.5,208.4,20.1,209,26.8,209,26.8,212.5,26.4,212.5,26.4,213.3,26.3,214.1,25.8,214.7,25.2,214.7,25.2,222.1,16.7,222.1,16.7,223.3,15.4,224.9,15.2,226.3,16.3,226.3,16.3,237.6,25.6,237.6,25.6,239,26.8,239.2,28.7,238,30.2,238,30.2,228.5,42,228.5,42,227.4,43.4,225.7,43.7,224.3,42.6,224.3,42.6,215.6,36.1,215.6,36.1,215,35.6,214,35.4,213.3,35.5,213.3,35.5,209.8,35.9,209.8,35.9,211.2,52.2,211.8,75.3,215.2,101.3],[306.7,0,305.2,20.8,308.6,38.7,309.7,51.5,309.7,51.5,313.2,51.7,313.2,51.7,313.8,51.7,314.2,51.3,314.1,50.7,314.1,50.7,314,49.6,314,49.6,314,48.9,314.4,48.1,315,47.7,315,47.7,322.8,43.3,322.8,43.3,323.8,42.7,325.3,42.8,326.4,43.5,326.4,43.5,334.3,48.3,334.3,48.3,335.4,48.9,336.3,50.2,336.4,51.5,336.4,51.5,337.4,64.1,337.4,64.1,337.5,65.3,336.9,66.6,335.9,67.1,335.9,67.1,328.8,71.2,328.8,71.2,327.8,71.8,326.3,71.7,325.2,71,325.2,71,316.6,65.8,316.6,65.8,315.9,65.4,315.3,64.6,315.3,63.8,315.3,63.8,315.2,62.7,315.2,62.7,315.1,62.1,314.7,61.7,314,61.6,314,61.6,310.6,61.5,310.6,61.5,311.3,69.8,311.5,81.6,314.8,94.8],[434.8,0,435.3,15.7,435.5,29.4,436,39.1,436,39.1,452.9,33.2,452.9,33.2,454.6,32.6,455.8,33.5,455.9,35.3,455.9,35.3,457,55.1,457,55.1,457.1,57,455.9,57.8,454.2,57.2,454.2,57.2,436.6,51,436.6,51,437.3,64.8,436.1,84.3,440.3,106.3],[547.8,0,552,15.7,552,29.7,552.8,39.7,552.8,39.7,558.3,39.8,558.3,39.8,559.1,39.8,559.5,39.4,559.4,38.6,559.4,38.6,558.8,31.7,558.8,31.7,558.7,30.3,559.5,29.9,560.8,30.8,560.8,30.8,578.1,43,578.1,43,580.1,44.4,580.2,46.1,578.5,47.4,578.5,47.4,563.2,58.9,563.2,58.9,562.1,59.7,561.2,59.3,561.1,57.8,561.1,57.8,560.5,50.9,560.5,50.9,560.5,50.2,559.9,49.7,559.2,49.7,559.2,49.7,553.7,49.5,553.7,49.5,554.7,60.5,558,75.6,555.9,93.5],[677.7,0,679.8,21.8,679.8,41,680.3,54.7,680.3,54.7,677.1,54.5,677.1,54.5,676.3,54.5,675.4,54.1,674.9,53.6,674.9,53.6,667.2,46.3,667.2,46.3,665.9,45.1,664.4,45.1,663.3,46.2,663.3,46.2,654,55.4,654,55.4,652.8,56.6,652.9,58.3,654.2,59.6,654.2,59.6,664.1,69.9,664.1,69.9,665.3,71.1,666.9,71.2,668,70.1,668,70.1,675.2,63.6,675.2,63.6,675.8,63.1,676.6,62.8,677.3,62.9,677.3,62.9,680.6,63,680.6,63,680.9,73.7,682,88.6,681.4,105.6],[786.7,0,784.4,20.8,784,39.2,783.3,52.2,779.3,52.2,776.7,51.1,773.4,48.5,766.6,43.3,752.7,44.2,752.3,52.9,751.8,61.6,765.3,66,772.7,62.8,776.2,61.1,778.9,60.7,782.8,61.7,782.2,72.6,780.7,87.7,781.1,105.1],[900.3,0,897.5,11.6,901.7,21.4,902.1,28.5,899.1,29.6,897.6,29.4,896.5,27.8,897.1,17.6,885.4,18.2,885,27.5,879.1,26.5,874.5,31.7,874.9,37.5,875.3,43.3,880.3,46.8,886,43.7,887.6,52.7,899.1,49.1,897.2,39.4,898.1,37.5,899.6,36.7,902.6,36.7,903.6,52.4,908.7,74.2,906.6,99.7],[126.5,95,124.9,120.3,123.6,142.5,123,158.3,119.1,158.4,116.6,157.9,114.3,156.6,114.9,153.1,114.7,145.9,110.6,145.5,102.8,145.3,98.1,152,97.8,160.3,97.5,168.7,101.7,176.3,109.4,177.7,113.5,178.1,114.3,171.1,113.9,167.4,116.2,166.7,118.8,166.7,122.7,167.6,122.3,175.7,119.2,186.9,122.6,200],[252.9,95.3,249.8,115.5,250.1,133.2,249.7,145.9,249.7,145.9,244,145.6,244,145.6,243.3,145.5,242.8,145,242.8,144.2,242.8,144.2,243,137,243,137,243.1,135.5,242.3,135,241,135.9,241,135.9,223.6,147.4,223.6,147.4,221.7,148.7,221.7,150.5,223.5,152,223.5,152,240,165.3,240,165.3,241.2,166.2,242,165.9,242.1,164.3,242.1,164.3,242.3,157.1,242.3,157.1,242.4,156.3,242.9,155.8,243.7,155.9,243.7,155.9,249.3,156.2,249.3,156.2,249,167.1,246.4,182.4,249.3,200],[369.4,100.9,367.7,124.6,364.7,145.3,363.5,160.1,359.8,160.4,357.5,159.5,354.6,157.4,348.4,153.3,335.8,155,335.1,162.8,334.5,170.7,346.7,173.8,353.5,170.3,356.7,168.6,359.2,168,362.7,168.7,362.1,176.5,358.2,187.2,361,200],[495.9,104.3,493.5,118.5,497.2,130.6,497.6,139.4,493.9,140.8,491.8,139.2,489.2,136.5,482.7,129.9,471.7,135,472.1,143.7,472.5,152.5,484.1,158.7,490,152.7,492.3,150.2,494.3,148.8,498.1,150.7,498.7,163,502.7,180.1,500.4,200],[596.2,101.2,591.9,117.8,593,132.7,592.1,143.2,589.1,143.4,587.6,142.7,586.8,140.9,588.9,131.4,577.7,128.8,575.9,137.5,570.5,135,565.4,138.7,564.9,144.4,564.4,150,568.8,154.7,574.6,153.3,574.8,162.3,586.2,161.9,585.8,152.2,587,150.6,588.5,150.3,591.4,151.1,590.3,163.3,590.1,180.5,587.7,200],[722.7,94.4,725.4,110.9,720.8,124.7,720,134.8,720,134.8,714.8,135.2,714.8,135.2,714.2,135.2,713.8,134.8,713.8,134.2,713.8,134.2,714.2,129.1,714.2,129.1,714.3,128,713.7,127.3,712.6,127.4,712.6,127.4,706.3,127.9,706.3,127.9,705.1,128,703.6,128.7,702.7,129.7,702.7,129.7,693,139.8,693,139.8,691.8,141,691.7,142.5,692.7,143.6,692.7,143.6,701,152.4,701,152.4,701.7,153.2,703.1,153.7,704.3,153.6,704.3,153.6,710.6,153.1,710.6,153.1,711.7,153,712.5,152.3,712.5,151.2,712.5,151.2,712.9,146,712.9,146,713,145.4,713.4,145,714.1,144.9,714.1,144.9,719.3,144.5,719.3,144.5,718.2,158.4,714,177.6,714.6,200],[839.1,98.1,844.4,118.7,842.5,137.3,843.5,150.4,846.3,150.4,847.7,149.7,848.5,147.9,846.6,139,857.1,135.9,858.7,144.2,863.9,141.5,868.6,144.7,869.1,150.1,869.5,155.5,865.4,160.1,859.9,159.1,859.7,167.6,848.9,167.9,849.3,158.6,848.3,157.2,846.8,156.9,844.1,157.8,844.9,168.4,843.1,183.4,847.3,200],[965.6,99.2,967.1,117.2,967.5,133,968.1,144.3,968.1,144.3,963.1,144.5,963.1,144.5,962.5,144.5,962.1,144.1,962.1,143.5,962.1,143.5,961.8,138.6,961.8,138.6,961.7,137.5,961,136.9,960,136.9,960,136.9,954,137.2,954,137.2,952.8,137.3,951.5,137.9,950.7,138.8,950.7,138.8,942.6,148.4,942.6,148.4,941.6,149.5,941.7,151,942.8,152,942.8,152,951.9,160.8,951.9,160.8,952.8,161.6,954.2,162.1,955.4,162.1,955.4,162.1,961.3,161.8,961.3,161.8,962.4,161.7,963,161,963,160,963,160,962.7,155,962.7,155,962.7,154.4,963.1,154,963.7,153.9,963.7,153.9,968.6,153.7,968.6,153.7,969.3,165.3,969.6,181.5,971.2,200],[0,106.2,15.4,102,29.1,102.4,38.9,101.6,38.9,101.6,38.8,104.7,38.8,104.7,38.8,105.4,38.4,106.2,38,106.8,38,106.8,31.2,114.4,31.2,114.4,30.2,115.6,30.2,117.1,31.2,118.1,31.2,118.1,40.2,126.5,40.2,126.5,41.4,127.5,43,127.4,44.2,126.1,44.2,126.1,53.6,116.3,53.6,116.3,54.7,115.1,54.8,113.6,53.8,112.6,53.8,112.6,47.4,106,47.4,106,47,105.5,46.7,104.7,46.7,104,46.7,104,46.8,101,46.8,101,60,99.9,78.3,97.1,99.6,98.1],[99.6,98.1,108.6,98.3,117.5,97.3,126.5,95],[126.5,95,144.8,96.4,160.9,96.8,172.4,97.6,172.4,97.6,173.1,92.3,173.1,92.3,173.2,91.6,172.8,91.1,172.1,91,172.1,91,169.3,90.8,169.3,90.8,167.7,90.7,166.8,89.6,167,88.1,167,88.1,168.2,79.3,168.2,79.3,168.5,77.5,169.8,76.3,171.7,76.5,171.7,76.5,188.9,77.7,188.9,77.7,190.7,77.8,191.8,79.1,191.5,80.9,191.5,80.9,190.4,89.7,190.4,89.7,190.2,91.3,189,92.2,187.5,92.1,187.5,92.1,184.7,91.9,184.7,91.9,184,91.9,183.4,92.3,183.3,93,183.3,93,182.6,98.3,182.6,98.3,190.8,98.9,202.3,97.6,215.2,101.3],[215.2,101.3,221.3,100,226.7,99.8,230.5,99.2,230.5,99.2,230.6,103.2,230.6,103.2,230.6,103.7,230.3,104,229.8,104.1,229.8,104.1,225.9,104.7,225.9,104.7,225.1,104.9,224.6,105.5,224.6,106.3,224.6,106.3,224.6,111.1,224.6,111.1,224.7,112,225.1,113,225.8,113.6,225.8,113.6,233,119.3,233,119.3,233.9,120,235,119.8,235.8,118.9,235.8,118.9,242.9,110.9,242.9,110.9,243.6,110.1,244,109,244,108,244,108,244,103.3,244,103.3,243.9,102.4,243.4,102,242.6,102.1,242.6,102.1,238.7,102.7,238.7,102.7,238.3,102.8,237.9,102.5,237.9,102,237.9,102,237.9,98.1,237.9,98.1,241.7,97.5,247.2,98,252.9,95.3],[252.9,95.3,266,96.3,277.4,96,285.5,96,286.3,98.3,286,99.5,284.5,101.8,280.6,106.5,277,110.1,279,115.3,281.2,121.5,290.4,122.1,292.5,115.5,296.5,122,305.5,121.3,305.9,115.1,306.2,109.8,301.6,106.3,296.2,101.7,294,99.4,293.3,98.2,293.5,95.9,298.8,95.8,306.3,97.4,314.8,94.8],[314.8,94.8,322.7,95.6,329.7,95.8,334.6,96.4,335.5,100.3,333.6,102.1,330.5,104.2,323,109.6,326.4,121.3,335.1,122.2,343.8,123.2,351.6,112.8,346.6,106.1,344.5,103.3,343.4,101.2,345.8,97.7,351.7,98.3,360.2,97.5,369.4,100.9],[369.4,100.9,379.9,103.8,389.3,103.8,395.9,104.3,397.1,100.7,397.2,98.3,396.6,96.1,393.2,96.3,386.6,95.3,387.2,91.4,389.1,84.2,396.5,80.5,404.4,81.1,412.3,81.7,418.3,86.5,417.6,93.7,416.9,97.6,410.2,97.6,406.9,96.8,405.5,98.9,404.8,101.3,404.7,105,413.6,105.7,425.9,108.6,440.3,106.3],[440.3,106.3,447.5,106.3,453.7,105.7,458.2,105.5,458.2,105.5,458.2,100.2,458.2,100.2,458.2,99.5,457.7,99,457,99,457,99,454.2,99.1,454.2,99.1,452.7,99.2,451.6,98.2,451.6,96.7,451.6,96.7,451.6,87.8,451.6,87.8,451.6,86,452.8,84.7,454.6,84.6,454.6,84.6,471.9,84,471.9,84,473.7,84,474.9,85.1,474.9,86.9,474.9,86.9,475,95.8,475,95.8,475,97.4,473.9,98.4,472.4,98.5,472.4,98.5,469.6,98.6,469.6,98.6,468.9,98.6,468.4,99.1,468.4,99.8,468.4,99.8,468.4,105.2,468.4,105.2,475.3,104.9,484.9,104,495.9,104.3],[495.9,104.3,508.5,103,519.3,100.1,527.1,98.7,527.1,98.7,526.9,95.5,526.9,95.5,526.9,94.9,526.5,94.6,525.9,94.7,525.9,94.7,524.9,94.8,524.9,94.8,524.2,95,523.4,94.7,523,94.1,523,94.1,518,87.2,518,87.2,517.3,86.3,517.2,85,517.8,83.8,517.8,83.8,521.4,76.1,521.4,76.1,521.9,74.9,523.1,74,524.2,73.8,524.2,73.8,535.9,71.7,535.9,71.7,537.1,71.5,538.3,72,539,72.9,539,72.9,543.6,79.2,543.6,79.2,544.3,80.1,544.3,81.5,543.8,82.6,543.8,82.6,539.9,91.1,539.9,91.1,539.5,91.8,538.8,92.3,538.1,92.5,538.1,92.5,537.1,92.7,537.1,92.7,536.5,92.8,536.2,93.2,536.2,93.8,536.2,93.8,536.4,97.1,536.4,97.1,541.3,96.2,548,94.2,555.9,93.5],[555.9,93.5,562.3,93.4,567.4,95.7,571.2,96.4,571.2,96.4,568.6,80.3,568.6,80.3,568.3,78.7,569.2,77.8,570.8,78.1,570.8,78.1,588.2,81.4,588.2,81.4,589.8,81.8,590.3,82.9,589.5,84.3,589.5,84.3,581.6,98.4,581.6,98.4,585.2,99.1,590.1,101.4,596.2,101.2],[596.2,101.2,607.3,100.6,616.9,101.1,623.8,101.4,624.1,99,623.6,97.8,621.5,95.2,616.3,90,611.9,86.1,612.8,80.6,613.8,74.2,623.3,73.9,626.9,81,629.7,74.3,639.3,75.5,641,82.1,642.5,87.7,638.4,91.2,633.7,95.8,631.9,98.2,631.5,99.4,632.1,101.9,644.4,102.5,661.9,101.1,681.4,105.6],[681.4,105.6,686.9,103.5,692.1,103.1,695.6,102.2,695.6,102.2,696.9,106.5,696.9,106.5,697.1,107,696.8,107.5,696.2,107.7,696.2,107.7,694,108.3,694,108.3,692.7,108.6,692.1,109.7,692.5,110.9,692.5,110.9,694.7,118,694.7,118,695.1,119.5,696.4,120.2,697.9,119.8,697.9,119.8,711.9,116,711.9,116,713.3,115.6,714,114.4,713.6,112.9,713.6,112.9,711.4,105.8,711.4,105.8,711,104.5,709.9,103.9,708.7,104.3,708.7,104.3,706.4,104.9,706.4,104.9,705.9,105,705.4,104.8,705.2,104.2,705.2,104.2,703.9,99.9,703.9,99.9,708.6,98.6,715.7,98.4,722.7,94.4],[722.7,94.4,735.8,94.2,746.5,98,754.3,99.5,754.3,99.5,752.5,104.7,752.5,104.7,752.3,105.4,751.6,105.8,750.9,105.6,750.9,105.6,744.1,104.4,744.1,104.4,742.6,104.1,741.9,104.8,742.4,106.1,742.4,106.1,748.8,123.9,748.8,123.9,749.5,125.9,751.2,126.2,753.1,124.7,753.1,124.7,770.3,111.2,770.3,111.2,771.6,110.2,771.4,109.4,770,109.1,770,109.1,763.1,107.9,763.1,107.9,762.4,107.7,762.1,107.2,762.3,106.5,762.3,106.5,764.1,101.2,764.1,101.2,768.4,102,774.3,103.5,781.1,105.1],[781.1,105.1,791.1,103.8,800,103.3,806.3,102.6,806.3,102.6,806,108.7,806,108.7,806,109.5,805.5,110.1,804.7,110.2,804.7,110.2,798.4,110.9,798.4,110.9,797.2,111.1,796.3,112,796.3,113.3,796.3,113.3,796,120.2,796,120.2,796,121.5,796.8,122.2,798,122.1,798,122.1,803.9,121.4,803.9,121.4,804.7,121.3,805.2,121.7,805.1,122.5,805.1,122.5,804.9,128.7,804.9,128.7,804.9,130.1,805.8,130.9,807.2,130.8,807.2,130.8,812.7,130.1,812.7,130.1,814.1,129.9,815,128.9,815.1,127.4,815.1,127.4,815.3,121.3,815.3,121.3,815.3,120.5,815.9,119.9,816.7,119.8,816.7,119.8,822.5,119.1,822.5,119.1,823.8,119,824.7,118,824.7,116.8,824.7,116.8,825,109.9,825,109.9,825,108.6,824.2,107.8,822.9,108,822.9,108,816.7,108.7,816.7,108.7,815.9,108.8,815.4,108.3,815.4,107.6,815.4,107.6,815.7,101.4,815.7,101.4,821.5,100.7,830,101.3,839.1,98.1],[839.1,98.1,849.8,99.8,859.2,98.8,865.9,98.9,867.8,102.7,866.5,104.7,864.2,107.1,858.5,113,865.2,124.4,873.8,124.6,882.5,124.8,887.1,113.7,880.3,107.5,877.5,104.9,875.8,102.9,877,99.2,884.4,99.4,894.8,98.7,906.6,99.7],[906.6,99.7,912,97.1,916.7,98.3,920.1,98.3,920.1,98.3,912.2,81,912.2,81,911.4,79.3,912.1,78.1,914,78.1,914,78.1,934,77.9,934,77.9,935.8,77.9,936.8,79.1,936.3,80.8,936.3,80.8,932,98.2,932,98.2,940.4,98.1,952.2,96.8,965.6,99.2],[965.6,99.2,991.6,100.7,1014.2,98.9,1030.4,98.7,1030.4,98.7,1029.7,93,1029.7,93,1029.7,92.2,1029.1,91.7,1028.3,91.8,1028.3,91.8,1022.3,91.8,1022.3,91.8,1021.1,91.9,1020.2,91.1,1020.1,89.9,1020.1,89.9,1019.3,83.4,1019.3,83.4,1019.2,82.2,1019.9,81.4,1021.1,81.4,1021.1,81.4,1026.7,81.3,1026.7,81.3,1027.5,81.3,1027.9,80.8,1027.8,80,1027.8,80,1027.1,74.3,1027.1,74.3,1027,72.9,1027.8,72,1029.1,72,1029.1,72,1034.4,71.9,1034.4,71.9,1035.7,71.9,1036.7,72.8,1036.9,74.1,1036.9,74.1,1037.6,79.9,1037.6,79.9,1037.7,80.6,1038.2,81.1,1039,81.1,1039,81.1,1044.6,81,1044.6,81,1045.8,81,1046.7,81.8,1046.8,83,1046.8,83,1047.6,89.5,1047.6,89.5,1047.7,90.7,1047,91.5,1045.8,91.5,1045.8,91.5,1039.8,91.6,1039.8,91.6,1039.1,91.6,1038.7,92.1,1038.7,92.9,1038.7,92.9,1039.4,98.6,1039.4,98.6,1046.1,98.5,1055.4,97.8,1066,97.8]],"pair":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[0,9],[1,9],[1,10],[2,10],[2,11],[3,11],[3,12],[4,12],[4,13],[5,13],[5,14],[6,14],[6,15],[7,15],[7,16],[8,16],[8,17]],"loop":[[1,-17],[2,-19,-18,-1],[3,-21,-20,-2],[4,-23,-22,-3],[5,-25,-24,-4],[6,-27,-26,-5],[7,-29,-28,-6],[8,-31,-30,-7],[-33,-32,-8],[17,18,9],[19,20,10,-9],[21,22,11,-10],[23,24,12,-11],[25,26,13,-12],[27,28,14,-13],[29,30,15,-14],[31,32,16,-15],[33,-16]],"top":9,"box":[[6,6,60,87],[112.1,6,87,63],[245.3,6,42,84],[345.3,6,84,69],[464.8,6,75,60],[586.8,6,60,63],[689.2,6,57,81],[794.3,6,75,87],[913.9,6,147,60],[6,134,84,60],[133.8,106.5,81,87],[258.2,127.8,69,66],[374.1,114.1,90,78],[514.1,107.7,45,87],[600.9,111.8,84,72],[728,136.4,108,57],[875.1,131.9,60,63],[977.9,104.9,75,90]]};
  var ids = CUT.ids, N = ids.length, idx = {}, P = [], F = CUT.w, LEN = 1500, LANE = 142, CATCH = 27, END = 24; // LEN: the belt while pieces are loose. END: what shows on either side of the finished puzzle
  function two(v) { return (+v).toFixed(1); }
  function curves(p) { var d = ""; for (var i = 2; i < p.length; i += 6) d += "C" + p.slice(i, i + 6).map(two).join(" "); return d; }
  function back(p) { var o = []; for (var i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o; }
  function along(p, out) { // points on a side, to measure with
    for (var i = 0; i + 7 < p.length; i += 6) for (var s = 0; s <= 6; s++) {
      var t = s / 6, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      out.push([a * p[i] + b * p[i + 2] + c * p[i + 4] + d * p[i + 6], a * p[i + 1] + b * p[i + 3] + c * p[i + 5] + d * p[i + 7]]);
    }
  }
  ids.forEach(function (id, i) {
    var up = i < CUT.top, first = i === 0 || i === CUT.top, last = i === CUT.top - 1 || i === N - 1, list = CUT.loop[i].map(function (n) { var s = CUT.sides[Math.abs(n) - 1]; return n < 0 ? back(s) : s; });
    var mids = CUT.loop[i].filter(function (n) { return CUT.pair[Math.abs(n) - 1][0] < CUT.top && CUT.pair[Math.abs(n) - 1][1] >= CUT.top; }).length, corner = up ? [0, 0] : [0, 200], far = up ? [F, 0] : [F, 200], pts = [], d = "", at = null;
    function to(x, y) { d += (d ? "L" : "M") + two(x) + " " + two(y); pts.push([x, y]); at = [x, y]; }
    if (up && last) to(far[0], far[1]);
    list.forEach(function (s, k) {
      if (!at || Math.hypot(at[0] - s[0], at[1] - s[1]) > 0.05) to(s[0], s[1]);
      d += curves(s); along(s, pts); at = s.slice(-2);
      if (!up && last && k === mids - 1) to(far[0], far[1]);
    });
    if (first) to(corner[0], corner[1]);
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; }), x0 = Math.min.apply(0, xs), y0 = Math.min.apply(0, ys), x1 = Math.max.apply(0, xs), y1 = Math.max.apply(0, ys);
    idx[id] = i; P.push({ id: id, d: d + "Z", x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, pts: pts, near: [] });
  });
  CUT.pair.forEach(function (p, n) { P[p[0]].near.push({ to: ids[p[1]], side: n }); P[p[1]].near.push({ to: ids[p[0]], side: n }); });
  var WIDEST = Math.max.apply(0, P.map(function (p) { return p.w; }));

  // ---------- What's saved for this person ----------
  // at: where each piece's puzzle would start on the belt (joined pieces share one spot), its tilt and its height in the pile.
  var S = null;
  try { S = JSON.parse(localStorage.getItem("puzzle")); } catch (e) { S = null; }
  if (!S || S.v !== 3 || S.cut !== CUT.key || !ids.every(function (id) { var a = S.at && S.at[id]; return a && a.length === 4 && a.every(isFinite) && ids.indexOf(S.set[id]) >= 0; })) S = null;
  function save() { try { localStorage.setItem("puzzle", JSON.stringify(S)); } catch (e) { /* private window: it lasts until the page closes */ } }
  function mates(id) { return ids.filter(function (o) { return S.set[o] === S.set[id]; }); }
  function left() { var seen = {}; ids.forEach(function (id) { seen[S.set[id]] = 1; }); return Object.keys(seen).length - 1; } // joins still to make
  function long() { return left() ? LEN : F + 2 * END; }

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function reach(p, tilt) { // how far a tilted piece really goes from its middle: left, top, right, bottom
    var a = tilt * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), o = [0, 0, 0, 0];
    p.pts.forEach(function (q) { var x = (q[0] - p.cx) * c - (q[1] - p.cy) * s, y = (q[0] - p.cx) * s + (q[1] - p.cy) * c; o = [Math.min(o[0], x), Math.min(o[1], y), Math.max(o[2], x), Math.max(o[3], y)]; });
    return o;
  }
  // Strewn along two lanes, each piece in a space of its own. A piece lands within about a screen of where it belongs,
  // so its neighbors are never at the other end of the belt.
  function strew() {
    var best = null;
    for (var t = 0; t < 400 && !(best && best.bad === 0 && t > 40); t++) {
      var lanes = [[], []], sum = [0, 0], at = {}, bad = 0;
      P.forEach(function (p) {
        var tilt = rnd(-6, 6) * Math.min(1, 110 / p.w), r = reach(p, tilt); while (r[3] - r[1] > LANE - 5 && Math.abs(tilt) > 0.2) { tilt *= 0.7; r = reach(p, tilt); }
        var q = { p: p, tilt: tilt, r: r, w: r[2] - r[0], want: p.cx / F * LEN + rnd(-380, 380) }, l = Math.random() < 0.5 ? 0 : 1; lanes[l].push(q); sum[l] += q.w;
      });
      if (Math.max(sum[0] + lanes[0].length * 13, sum[1] + lanes[1].length * 13) > LEN - 24) continue;
      lanes.forEach(function (list, l) {
        list.sort(function (a, b) { return a.want - b.want; });
        var free = LEN - 24 - sum[l] - list.length * 12, cuts = list.map(function () { return rnd(0.25, 1); }), all = cuts.reduce(function (a, b) { return a + b; }, rnd(0.2, 0.8)), x = 12;
        list.forEach(function (q, n) {
          x += 12 * (n > 0) + free * cuts[n] / all; var slack = Math.max(0, LANE - 4 - (q.r[3] - q.r[1])) / 2, mid = l ? LANE / 2 : -LANE / 2;
          var cx = x - q.r[0], cy = mid - (q.r[1] + q.r[3]) / 2 + rnd(-slack, slack), fx = cx - q.p.cx; x += q.w;
          at[q.p.id] = [+fx.toFixed(1), +(cy - q.p.cy).toFixed(1), +q.tilt.toFixed(1), 10 + n + l];
          bad += Math.max(0, -130 - fx, fx - (LEN - F + 130)) / 40;
        });
      });
      P.forEach(function (p) { p.near.forEach(function (n) { if (Math.hypot(at[p.id][0] - at[n.to][0], at[p.id][1] - at[n.to][1]) < 60) bad += 2; }); }); // not already side by side
      if (!best || bad < best.bad) best = { bad: bad, at: at };
    }
    return best ? best.at : strew();
  }
  function fresh() { S = { v: 3, cut: CUT.key, at: strew(), set: {} }; ids.forEach(function (id) { S.set[id] = id; }); save(); }

  // ---------- Dressing a card as a piece ----------
  var pins = {}, order = [].slice.call(board.querySelectorAll(".pin")), hero = document.querySelector(".beyond .hero"), sec = document.querySelector(".board-sec"), head = document.querySelector(".site-header");
  order.forEach(function (p) { pins[p.getAttribute("data-pin")] = p; });
  if (!ids.every(function (id) { return pins[id]; }) || order.length !== N) return; // cards were added or removed: cut the puzzle again
  function title(id) { var p = pins[id]; return (p.querySelector("figcaption b") || p.querySelector(".pz small")).textContent; }
  var on = false, k = 0, s = 0, start = 0, travel = 0, H = 0, vw = 0, topZ = 50, held = null, run, stage, belt, bar, glow;
  function box(cls) { var d = document.createElement("div"); d.className = cls; return d; }
  function build() { // wrappers that only exist in Fun Mode
    run = box("bt-run"); stage = box("bt-stage"); belt = box("bt"); bar = box("bt-bar");
    hero.parentNode.insertBefore(run, hero); run.appendChild(stage); stage.appendChild(hero); stage.appendChild(sec); stage.appendChild(bar); board.appendChild(belt);
    bar.innerHTML = '<span class="bt-way" aria-hidden="true"><i></i></span><span class="bt-count" role="status"></span><button class="btn small bt-again" type="button">Start over</button>';
    bar.querySelector(".bt-again").addEventListener("click", function () { var was = left() < N - 1; fresh(); lay(); if (was && !reduce) board.animate([{ opacity: 0.35 }, { opacity: 1 }], 350); });
    glow = document.createElement("div"); glow.className = "bt-glow"; belt.appendChild(glow);
    ids.slice().sort(function (a, b) { return S.at[a][0] + P[idx[a]].cx - S.at[b][0] - P[idx[b]].cx; }).forEach(function (id) { belt.appendChild(pins[id]); }); // Tab goes along the belt
    board.classList.add("conv"); html.classList.add("belted");
    P.forEach(function (p, i) {
      var el = pins[p.id], vb = two(p.x - 4) + " " + two(p.y - 4) + " " + two(p.w + 8) + " " + two(p.h + 8);
      el.classList.add("jig"); el.setAttribute("data-tone", CUT.tone[i]); el.setAttribute("aria-describedby", "bt-help");
      el.insertAdjacentHTML("afterbegin", '<svg class="jig-cut" viewBox="' + vb + '" aria-hidden="true"><path class="jig-side" d="' + p.d + '"/><path class="jig-face" d="' + p.d + '"/><path class="jig-fit" d=""/></svg>');
    });
  }
  function unbuild() {
    order.forEach(function (el) {
      var cut = el.querySelector(".jig-cut"), m = el.querySelector(".pz-in > img, .pz-in > .art, .pz-in > video"); if (cut) cut.remove();
      el.classList.remove("jig", "bare", "short", "held", "click", "tapped"); el.removeAttribute("data-tone"); el.removeAttribute("aria-describedby"); el.removeAttribute("data-mates"); ["transform", "z-index", "width", "height", "--fs"].forEach(function (q) { el.style.removeProperty(q); });
      el.querySelector(".pz-in").style.cssText = ""; if (m) m.style.width = m.style.height = ""; board.appendChild(el);
    });
    run.parentNode.insertBefore(hero, run); run.parentNode.insertBefore(sec, run); belt.remove(); run.remove(); run = null;
    board.classList.remove("conv"); board.style.height = ""; html.classList.remove("belted");
  }
  // The picture and the words go in the part of the piece no knob or notch reaches, and shrink until all of it shows.
  function fit(id) {
    var i = idx[id], p = P[i], b = CUT.box[i], el = pins[id], inn = el.querySelector(".pz-in"), w = b[2] * k, h = b[3] * k, small;
    el.style.width = (p.w + 8) * k + "px"; el.style.height = (p.h + 8) * k + "px";
    inn.style.cssText = "left:" + (b[0] - p.x + 4) * k + "px;top:" + (b[1] - p.y + 4) * k + "px;width:" + w + "px;height:" + h + "px;";
    function over() { return inn.scrollWidth > inn.clientWidth + 0.5 || inn.scrollHeight > inn.clientHeight + 0.5; }
    function shrink(from, to) { for (var f = from; ; f -= 0.5) { el.style.setProperty("--fs", f + "px"); if (!over()) return true; if (f <= to) return false; } }
    el.classList.remove("bare", "short");
    if (el.querySelector(".pz-in > q")) { // the quote if there's room for it, else the title
      if (shrink(Math.min(24, 9.6 * k), 12.5)) return;
      if (id !== "research") { el.classList.add("short"); if (shrink(Math.min(24, 9 * k), 9)) return; el.classList.add("bare"); el.style.setProperty("--fs", 9 * k + "px"); return; }
      shrink(12.5, 6); return;
    }
    var pic = inn.querySelector("img, .art, video"), cap = inn.querySelector("figcaption"), ar = 4 / 3;
    if (pic.tagName === "IMG" && pic.naturalWidth) ar = pic.naturalWidth / pic.naturalHeight;
    pic.style.width = pic.style.height = "0px"; small = !shrink(Math.min(19, 6.8 * k), 9.5); if (small || k < 0.95) el.classList.add("bare");
    var room = h - (el.classList.contains("bare") ? 0 : cap.offsetHeight + 3.4 * k + 2), pw = Math.min(w, room * ar); pic.style.width = pw.toFixed(1) + "px"; pic.style.height = (pw / ar).toFixed(1) + "px";
  }
  function put(id) {
    var a = S.at[id], p = P[idx[id]], el = pins[id];
    el.style.transform = "translate(" + ((a[0] + p.x - 4) * k).toFixed(2) + "px," + (H / 2 + (a[1] + p.y - 4) * k).toFixed(2) + "px) rotate(" + a[2] + "deg)"; el.style.zIndex = a[3];
  }
  function marks() {
    var n = left(), all = !n; board.classList.toggle("whole", all);
    bar.querySelector(".bt-count").textContent = n === N - 1 ? "" : all ? "The puzzle is finished." : n + (n === 1 ? " join to go" : " joins to go"); bar.classList.toggle("some", n < N - 1);
    ids.forEach(function (id) { var m = mates(id).length; pins[id].setAttribute("data-mates", m); });
  }

  // ---------- The belt runs with the page's own scrolling, so a wheel, a touchpad, a finger and the keys all work ----------
  function turn() {
    if (!on) return;
    s = Math.max(0, Math.min(travel, window.scrollY - start));
    belt.style.transform = "translate3d(" + -s.toFixed(1) + "px,0,0)"; bar.style.setProperty("--way", travel ? (s / travel).toFixed(4) : 0);
    if (held && held.last) carry(held.last[0], held.last[1]);
  }
  function scrollBelt(by) { window.scrollTo({ top: window.scrollY + by, behavior: "instant" }); turn(); }
  function goTo(x, how) { window.scrollTo({ top: start + Math.max(0, Math.min(travel, x)), behavior: how || (reduce ? "instant" : "smooth") }); if (how) turn(); }
  function bring(id, how) { var p = P[idx[id]]; goTo((S.at[id][0] + p.cx) * k - vw / 2, how); }
  var svh = box("bt-svh"); document.body.appendChild(svh); // the screen's height with a phone's address bar showing
  function lay() {
    var want = html.getAttribute("data-fx") !== "off", was = on && window.scrollY > start ? s / k : null, first = false;
    if (!want) { if (on) { unbuild(); on = false; } return; }
    if (!S) { fresh(); first = true; }
    if (!on) { build(); on = true; }
    vw = html.clientWidth;
    var full = svh.offsetHeight || window.innerHeight, hh = head.offsetHeight, th = hero.offsetHeight, bh = bar.offsetHeight, room = full - hh - bh, pinned = vw >= 700 && room - th >= 430;
    H = Math.max(230, pinned ? room - th : room); k = Math.min((H - 38) / (2 * LANE), (vw - 12) / (WIDEST + 14), 3.6);
    H = Math.floor(Math.min(H, 2 * LANE * k * 1.3 + 38)); board.style.height = H + "px";
    travel = Math.max(0, Math.round(long() * k - vw)); run.style.setProperty("--vw", vw + "px"); belt.style.width = long() * k + "px"; board.style.setProperty("--k", k);
    var top = hh - (pinned ? 0 : th); stage.style.top = top + "px"; run.style.height = stage.offsetHeight + travel + "px"; start = Math.round(run.getBoundingClientRect().top + window.scrollY - top);
    ids.forEach(function (id) { topZ = Math.max(topZ, S.at[id][3]); fit(id); put(id); }); marks();
    if (was !== null) goTo(was * k, "instant"); turn();
    return first;
  }
  window.addEventListener("scroll", turn, { passive: true });

  // ---------- Moving and joining ----------
  function lift(id, x, y) {
    var all = mates(id); topZ++;
    held = { id: id, all: all, from: all.map(function (o) { return S.at[o].slice(0, 2); }), grab: world(x, y), last: [x, y], hit: null };
    all.forEach(function (o) { S.at[o][2] = 0; S.at[o][3] = topZ; pins[o].classList.add("held"); put(o); }); pins[id]._moved = true; fits(all);
  }
  function world(x, y) { var r = board.getBoundingClientRect(); return [(x - r.left + s) / k, (y - r.top - H / 2) / k]; }
  function fits(all) { // the sides that belong on the piece in hand light up
    P.forEach(function (p) {
      var d = ""; if (all) p.near.forEach(function (n) { if ((all.indexOf(p.id) >= 0) !== (all.indexOf(n.to) >= 0)) { var q = CUT.sides[n.side]; d += "M" + q[0] + " " + q[1] + curves(q); } });
      pins[p.id].querySelector(".jig-fit").setAttribute("d", d);
    });
  }
  function carry(x, y) {
    var w = world(x, y), dx = w[0] - held.grab[0], dy = w[1] - held.grab[1], p = P[idx[held.id]], n = held.all.indexOf(held.id), h = H / 2 / k;
    held.last = [x, y]; // the piece in hand stays on the belt
    dx = Math.max(-held.from[n][0] - p.cx, Math.min(LEN - held.from[n][0] - p.cx, dx)); dy = Math.max(-h - held.from[n][1] - p.cy + 30, Math.min(h - held.from[n][1] - p.cy - 30, dy));
    held.all.forEach(function (o, i) { S.at[o][0] = held.from[i][0] + dx; S.at[o][1] = held.from[i][1] + dy; put(o); });
    show(closest(held.all, CATCH));
  }
  function level(y) { var h = H / 2 / k - 4; return Math.max(-h, Math.min(h - 200, y)); } // the height at which both rows fit on the belt
  function closest(all, far) { // the nearest neighbor that isn't joined yet. One lying too low or too high for a second row counts from where the pair will slide to
    var hit = null;
    all.forEach(function (o) { P[idx[o]].near.forEach(function (n) {
      if (all.indexOf(n.to) >= 0) return;
      var a = S.at[o], b = S.at[n.to], d = Math.hypot(a[0] - b[0], Math.min(Math.abs(a[1] - b[1]), Math.abs(a[1] - level(b[1])))); if (d < far) { far = d; hit = { to: n.to, side: n.side }; }
    }); });
    return hit;
  }
  function show(hit) { // the place it will click into
    if (held && held.hit === (hit ? hit.side : null)) return;
    if (held) held.hit = hit ? hit.side : null;
    if (!hit) { glow.innerHTML = ""; return; }
    var a = S.at[hit.to], q = CUT.sides[hit.side];
    glow.style.transform = "translate(" + a[0] * k + "px," + (H / 2 + a[1] * k) + "px)"; glow.innerHTML = '<svg width="' + F * k + '" height="' + 200 * k + '" viewBox="0 0 ' + F + ' 200"><path d="M' + q[0] + " " + q[1] + curves(q) + '"/></svg>';
  }
  function settle(id) { // let go: click onto every neighbor that's close enough
    var all = mates(id), hit, got = null, n;
    while ((hit = closest(all, CATCH))) {
      var o = S.at[hit.to]; got = got || hit.to; pins[id].classList.remove("click"); void pins[id].offsetWidth;
      all.forEach(function (q) { S.at[q][0] = o[0]; S.at[q][1] = o[1]; S.set[q] = S.set[hit.to]; });
      all = mates(hit.to); all.forEach(function (q) { S.at[q][0] = o[0]; S.at[q][1] = o[1]; S.at[q][2] = 0; });
    }
    n = all.length;
    if (got && n === N) { // finished: the belt is only as long as the puzzle now, and what's on the screen stays put
      var shift = (END - S.at[id][0]) * k; all.forEach(function (q) { S.at[q] = [END, -100, 0, 2]; }); save(); board.classList.add("still"); lay(); goTo(s + shift, "instant"); void board.offsetWidth; board.classList.remove("still");
    } else if (n > 1) { // joined pieces lie under the loose ones, and leave room on the belt for both rows
      var a = S.at[id], x = Math.max(6, Math.min(LEN - F - 6, a[0])), y = level(a[1]), dx = x - a[0];
      all.forEach(function (q) { S.at[q] = [x, y, 0, 2]; });
      if (Math.abs(dx) > 1) goTo(s + dx * k); // the belt follows, so it stays in front of you
    }
    all.forEach(put);
    if (got) { all.forEach(function (q) { pins[q].classList.add("click"); pins[q].style.setProperty("--n", Math.abs(P[idx[q]].cx - P[idx[id]].cx) / 100); }); setTimeout(function () { all.forEach(function (q) { pins[q].classList.remove("click"); }); }, n === N ? 2200 : 500); if (navigator.vibrate) navigator.vibrate(15); marks(); }
    save(); return got;
  }
  function drop() { if (!held) return; var h = held; held = null; glow.innerHTML = ""; fits(null); h.all.forEach(function (o) { pins[o].classList.remove("held"); }); settle(h.id); }
  // holding a piece at the end of the screen runs the belt that way
  function edge() {
    if (!held) return;
    var r = board.getBoundingClientRect(), z = Math.min(90, vw * 0.16), x = held.last[0] - r.left, v = x < z ? x / z - 1 : x > vw - z ? 1 - (vw - x) / z : 0;
    if (v) { var y = window.scrollY + Math.max(-1, Math.min(1, v)) * 15; y = Math.max(start, Math.min(start + travel, y)); if (Math.abs(y - window.scrollY) >= 1) { window.scrollTo({ top: y, behavior: "instant" }); turn(); } }
    requestAnimationFrame(edge);
  }

  // ---------- Mouse and pen: drag a piece to move it, drag the belt to run it, click a piece to open it ----------
  ids.forEach(function (id) {
    var el = pins[id];
    el.querySelectorAll(".pz img").forEach(function (im) { im.addEventListener("load", function () { if (on && k) fit(id); }); });
    el.addEventListener("dragstart", function (e) { if (on) e.preventDefault(); });
    el.addEventListener("contextmenu", function (e) { if (held) e.preventDefault(); });
    el.addEventListener("focus", function () { if (on && !held && el.matches(":focus-visible") && !down) bring(id); });
    el.addEventListener("keydown", function (e) { // the arrow keys move the piece that has the focus
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!on || !d || e.ctrlKey || e.metaKey || e.altKey || el.classList.contains("tapped")) return;
      e.preventDefault(); e.stopPropagation(); var all = mates(id), step = e.shiftKey ? 3 : 12, h = H / 2 / k, p = P[idx[id]];
      if (all.length === N) { goTo(s + d[0] * 300); return; }
      if (all.length === 1) S.at[id][3] = ++topZ;
      var x = Math.max(-p.cx, Math.min(LEN - p.cx, S.at[id][0] + d[0] * step)), y = Math.max(-h - p.cy + 30, Math.min(h - p.cy - 30, S.at[id][1] + d[1] * step));
      all.forEach(function (o) { S.at[o][0] = x; S.at[o][1] = y; S.at[o][2] = 0; put(o); }); fits(all);
      if (closest(all, 14)) { fits(null); settle(id); } else save();
      var px = (S.at[id][0] + p.cx) * k - s; if (px < vw * 0.2 || px > vw * 0.8) bring(id);
    });
    el.addEventListener("blur", function () { el.classList.remove("tapped"); if (on && !held) fits(null); });
    var into = Element.prototype.scrollIntoView; // links to beyond/#research bring that piece onto the screen
    el.scrollIntoView = function () { if (on) bring(id, "instant"); else into.apply(el, arguments); };
  });
  var down = null; // {id, x, y, moved} of the press under way
  function pieceAt(e) { var p = e.target.closest && e.target.closest(".pin"); return p ? p.getAttribute("data-pin") : null; }
  board.addEventListener("pointerdown", function (e) {
    if (!on || e.pointerType === "touch" || e.button !== 0) return;
    var id = pieceAt(e); down = { id: id, x: e.clientX, y: e.clientY, last: e.clientX, v: 0 }; if (id) { pins[id]._moved = false; pins[id].classList.add("tapped"); pins[id].focus({ preventScroll: true }); } // tapped: no outline, and the arrow keys still run the belt
    e.preventDefault(); board.setPointerCapture(e.pointerId);
  });
  board.addEventListener("pointermove", function (e) {
    if (!down || e.pointerType === "touch") return;
    if (!down.moved) { if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) return; down.moved = true; if (down.id) { lift(down.id, down.x, down.y); requestAnimationFrame(edge); } else board.classList.add("pulling"); }
    if (held) carry(e.clientX, e.clientY); else { scrollBelt(down.last - e.clientX); down.last = e.clientX; }
  });
  function up(e) {
    if (!down || e.pointerType === "touch") return; var d = down; down = null; board.classList.remove("pulling");
    if (d.id) { pins[d.id]._moved = true; setTimeout(function () { pins[d.id]._moved = false; }, 0); } // the board holds the press, and only some browsers still send the piece a click: open it here, once
    if (held) drop(); else if (d.id && !d.moved && e.type === "pointerup") window.Pins.open(pins[d.id]);
  }
  board.addEventListener("pointerup", up); board.addEventListener("pointercancel", up);
  board.addEventListener("wheel", function (e) { // sideways on a touchpad runs the belt too
    if (!on || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); scrollBelt(e.deltaX * (e.deltaMode ? 24 : 1));
  }, { passive: false });

  // ---------- Touch: swipe either way to run the belt, press and hold a piece to pick it up, tap to open it ----------
  var tc = null, glide = 0;
  board.addEventListener("touchstart", function (e) {
    cancelAnimationFrame(glide); if (!on) return;
    if (tc) clearTimeout(tc.wait); if (e.touches.length !== 1) { drop(); tc = null; return; }
    var t = e.touches[0], id = pieceAt(e), me = tc = { x: t.clientX, y: t.clientY, last: t.clientX, at: e.timeStamp, v: 0, way: "", wait: 0 };
    if (id) { pins[id]._moved = false; me.wait = setTimeout(function () { if (tc !== me || me.way) return; me.way = "piece"; lift(id, me.x, me.y); if (navigator.vibrate) navigator.vibrate(12); requestAnimationFrame(edge); }, 230); }
  }, { passive: true });
  board.addEventListener("touchmove", function (e) {
    if (!tc) return; var t = e.touches[0];
    if (tc.way === "piece") { e.preventDefault(); if (held) carry(t.clientX, t.clientY); return; }
    if (!tc.way) { var dx = Math.abs(t.clientX - tc.x), dy = Math.abs(t.clientY - tc.y); if (Math.max(dx, dy) < 8) return; clearTimeout(tc.wait); tc.way = dx > dy ? "belt" : "page"; tc.last = t.clientX; tc.at = e.timeStamp; }
    if (tc.way === "belt") { if (e.cancelable) e.preventDefault(); var by = tc.last - t.clientX, ms = Math.max(1, e.timeStamp - tc.at); tc.v = tc.v * 0.6 + by / ms * 0.4; tc.last = t.clientX; tc.at = e.timeStamp; scrollBelt(by); }
  }, { passive: false });
  function off(e) {
    if (!tc) return; clearTimeout(tc.wait); var t = tc; tc = null;
    if (t.way === "piece") { if (e.cancelable) e.preventDefault(); drop(); }
    if (t.way === "belt" && !reduce && e.type === "touchend" && e.timeStamp - t.at < 60) { // it coasts to a stop, like any other scrolling
      var v = t.v * 16, last = 0; glide = requestAnimationFrame(function go(now) { var f = last ? Math.min(3, (now - last) / 16.7) : 1; last = now; scrollBelt(v * f); v *= Math.pow(0.95, f); if (Math.abs(v) > 0.4) glide = requestAnimationFrame(go); });
    }
  }
  board.addEventListener("touchend", off); board.addEventListener("touchcancel", off);

  // ---------- Keys: left and right run the belt when no piece has the focus ----------
  document.addEventListener("keydown", function (e) {
    if (!on || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight") || document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (window.scrollY > start + travel + 40) return;
    e.preventDefault(); goTo(s + (e.key === "ArrowRight" ? 1 : -1) * Math.min(vw * 0.6, 520));
  });
  var help = document.createElement("p"); help.id = "bt-help"; help.hidden = true; help.textContent = "Press Enter to open it. The arrow keys move this piece; it joins a neighbor when it's close to its place."; document.body.appendChild(help);

  document.addEventListener("fxchange", function () { drop(); lay(); });
  var again = 0, seen = "";
  function size() { return window.innerWidth + "x" + (window.innerWidth < 700 ? svh.offsetHeight : window.innerHeight); } // a phone's address bar sliding away changes nothing
  window.addEventListener("resize", function () { clearTimeout(again); again = setTimeout(function () { if (on && size() !== seen) { drop(); lay(); } seen = size(); }, 80); });
  if (S || html.getAttribute("data-fx") !== "off") {
    lay(); seen = size();
    if (on && !reduce && !location.hash && window.scrollY < start + 2 && belt.animate) belt.animate([{ translate: Math.round(vw * 0.8) + "px 0" }, { translate: "0 0" }], { duration: 1150, easing: "cubic-bezier(0.16, 0.8, 0.3, 1)" }); // the belt rolls in, from the right
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (on && !held) lay(); });
})();
