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
  var CUT = {"key":"bfa9cf","w":998.0,"ids":["research","keyboard","rio","lessons","firepit","eagle-scout","agents","website","backpacking","appa","belljar","snow","friendsgiving","extinction","excavation","corvette","boats"],"tone":"rybrybryybrybrybr","sides":[[167.4,0,163.7,23.9,164.2,45.1,163.1,60.1,166.9,61.9,169.1,60.4,171.9,57.8,178.8,51.4,190.1,57.6,189.5,66.7,188.8,75.9,176.6,81.4,170.7,74.7,168.3,71.9,166.3,70.3,162.2,71.9,161.8,78.2,163.3,87.1,160.3,97],[290.7,0,286.7,15.2,288.1,28.7,287.7,38.3,291.2,38.4,293.6,37.5,296.7,35.3,303.3,30.9,315.5,32,315.2,39.8,314.8,47.5,302.4,51.1,296.2,48,293.2,46.4,290.9,46,287.3,46.8,286.7,60,284.9,78.5,286.6,99.7],[390,0,389.5,19.6,388.2,36.8,387.8,49.1,387.8,49.1,393.7,48.7,393.7,48.7,394.4,48.7,395,48.1,395,47.4,395,47.4,395.1,44.3,395.1,44.3,395.1,42.7,396.3,41.5,398,41.4,398,41.4,407.6,40.8,407.6,40.8,409.6,40.7,410.9,42,410.8,43.9,410.8,43.9,410.2,62.7,410.2,62.7,410.2,64.7,408.8,66.1,406.8,66.2,406.8,66.2,397.2,66.8,397.2,66.8,395.5,66.9,394.4,65.8,394.4,64.1,394.4,64.1,394.5,61.1,394.5,61.1,394.6,60.3,394.1,59.8,393.3,59.9,393.3,59.9,387.4,60.2,387.4,60.2,387.1,70.2,384.8,84,386.8,100],[509.1,0,509.6,12.9,508.7,24.2,508.2,32.2,508.2,32.2,513.5,32.8,513.5,32.8,514.1,32.9,514.6,32.5,514.6,31.8,514.6,31.8,515,26.5,515,26.5,515.1,25.4,515.8,24.7,517,24.8,517,24.8,523.4,25.5,523.4,25.5,524.6,25.7,526,26.4,526.9,27.5,526.9,27.5,535.5,38.3,535.5,38.3,536.5,39.6,536.4,41.2,535.2,42.2,535.2,42.2,525.3,51.1,525.3,51.1,524.4,51.9,522.9,52.4,521.7,52.3,521.7,52.3,515.3,51.6,515.3,51.6,514.1,51.4,513.4,50.6,513.5,49.5,513.5,49.5,513.8,44.1,513.8,44.1,513.9,43.5,513.5,43,512.9,42.9,512.9,42.9,507.5,42.4,507.5,42.4,506.7,55.5,507.6,74,503,94.9],[622,0,620.9,15.2,623,28.3,623.7,37.7,623.7,37.7,627,37.3,627,37.3,627.6,37.3,628,36.8,628,36.2,628,36.2,627.9,35.2,627.9,35.2,627.8,34.4,628.2,33.6,628.8,33.1,628.8,33.1,636.4,27.6,636.4,27.6,637.4,26.8,638.8,26.7,639.9,27.2,639.9,27.2,647.4,30.7,647.4,30.7,648.5,31.2,649.3,32.4,649.4,33.6,649.4,33.6,650.3,45.9,650.3,45.9,650.4,47.2,649.8,48.5,648.8,49.2,648.8,49.2,641.9,54.3,641.9,54.3,640.9,55,639.5,55.2,638.4,54.7,638.4,54.7,630.2,50.8,630.2,50.8,629.5,50.5,629,49.8,628.9,49,628.9,49,628.9,48,628.9,48,628.8,47.4,628.4,47,627.8,47.1,627.8,47.1,624.4,47.4,624.4,47.4,625.3,59.5,625.4,76.5,629.3,95.7],[741.4,0,741,20.4,742,38.2,742.5,50.9,742.5,50.9,748.2,50.1,748.2,50.1,748.9,50,749.4,49.5,749.4,48.7,749.4,48.7,749.3,45.8,749.3,45.8,749.2,44.1,750.2,42.9,751.9,42.6,751.9,42.6,761.2,41.3,761.2,41.3,763.1,41,764.4,42.1,764.5,44,764.5,44,765.3,62.3,765.3,62.3,765.3,64.2,764.1,65.7,762.2,66,762.2,66,752.9,67.3,752.9,67.3,751.2,67.6,750.1,66.6,750,65,750,65,749.9,62.1,749.9,62.1,749.9,61.3,749.4,60.9,748.6,61,748.6,61,743,61.8,743,61.8,743.4,71.2,742.3,84.4,745.5,99.4],[879.3,0,875.2,18.3,876.2,34.7,875.3,46.3,875.3,46.3,872.2,46,872.2,46,871.5,46,870.7,45.6,870.2,45,870.2,45,863.4,37.6,863.4,37.6,862.3,36.5,860.8,36.4,859.6,37.4,859.6,37.4,849.5,46.2,849.5,46.2,848.2,47.3,848.1,48.9,849.2,50.3,849.2,50.3,857.9,60.6,857.9,60.6,858.9,61.9,860.4,62,861.7,61,861.7,61,869.4,54.9,869.4,54.9,870,54.4,870.9,54.2,871.6,54.2,871.6,54.2,874.7,54.5,874.7,54.5,873.8,66.8,873.5,84.1,871.7,103.7],[99.8,94.9,100.2,113,102.2,128.7,102.8,139.9,105.5,140.1,106.8,139.4,109.3,136.9,114.3,130.9,118,125.7,124,126.3,131,126.8,132.3,137,125.2,141.4,132.7,143.8,132.5,154.2,125.6,156.6,119.7,158.8,115.5,154.7,110,150.1,107.2,148.4,105.9,148,103.3,148.9,104,161.7,107.3,179.4,105.3,200],[225.5,104.5,224.2,122,226,137.2,226.3,148.2,226.3,148.2,231.5,147.3,231.5,147.3,232.2,147.2,232.7,146.7,232.7,146,232.7,146,232.5,139.4,232.5,139.4,232.4,137.9,233.2,137.4,234.3,138.1,234.3,138.1,250.2,147.1,250.2,147.1,251.9,148.1,252,149.7,250.3,151.3,250.3,151.3,235.2,165.1,235.2,165.1,234.1,166.1,233.3,165.8,233.3,164.4,233.3,164.4,233,157.8,233,157.8,233,157.1,232.5,156.7,231.8,156.8,231.8,156.8,226.6,157.6,226.6,157.6,227,168.2,227.5,183.1,228.6,200],[341.3,99.8,341.1,117.2,343.6,132.3,344.3,143.1,346.9,143.8,348.1,143.4,350.5,141.6,355.3,137,358.8,132.9,364.6,134.6,371.4,136.5,372.8,146.4,366,149.1,373.3,152.9,373.2,162.6,366.6,163.5,360.9,164.3,356.8,159.6,351.4,154.2,348.7,151.9,347.4,151.3,344.9,151.6,345.8,163.7,348.4,180.5,348.2,200],[441.1,94.4,438.5,114.6,442.4,131.9,443,144.4,446.5,144.7,448.8,144.4,450.9,143.3,450.3,140.1,450.4,133.7,454.1,133.5,461.1,133.7,465.5,139.9,465.9,147.5,466.3,155.1,462.5,161.7,455.6,162.6,451.9,162.8,451.1,156.4,451.4,153.1,449.2,152.3,446.9,152.2,443.4,152.8,444,164.6,446.6,181,446.4,200],[566.9,104.2,561.7,126.3,563.1,146.1,562.1,160.1,564.7,160.5,566.1,159.9,568.9,157.7,574.6,152.2,579,147.4,584.9,148.5,591.8,149.7,591.9,160,584.2,163.8,591.4,166.9,589.9,177.3,582.7,179,576.6,180.5,572.9,176.1,568,170.9,565.5,168.9,564.2,168.4,561.5,169.1,560.9,176.8,561.2,187.7,560.1,200],[682.6,98.9,678,118.5,680.1,136,679.4,148.4,679.4,148.4,682.5,148.5,682.5,148.5,683.3,148.5,684.1,148.2,684.7,147.8,684.7,147.8,692.4,141.3,692.4,141.3,693.7,140.3,695.2,140.4,696.3,141.6,696.3,141.6,705.2,151.6,705.2,151.6,706.3,152.9,706.2,154.6,704.9,155.8,704.9,155.8,694.9,165,694.9,165,693.7,166.1,692.2,166,691.1,164.9,691.1,164.9,684.1,157.7,684.1,157.7,683.6,157.2,682.8,156.8,682.1,156.8,682.1,156.8,678.9,156.6,678.9,156.6,678.3,167.5,679.7,182.8,676.8,200],[782.4,102.6,778.6,118.5,779.4,132.5,779,142.6,781.9,143.1,783.4,142.7,784.5,141,783.7,131.3,795.1,130.1,795.7,139.1,801.5,137.2,806,141.5,805.7,147.2,805.4,152.9,800.6,157,795,154.8,793.6,163.7,782.3,161.9,784,152.3,783.1,150.6,781.6,150,778.6,150.5,778.1,162.8,775.4,180.1,778,200],[898.2,105.4,896.1,125,896.1,142.2,895.7,154.5,895.7,154.5,901.3,154.5,901.3,154.5,902,154.5,902.5,154,902.6,153.2,902.6,153.2,902.8,146.2,902.8,146.2,902.9,144.7,903.7,144.3,904.9,145.2,904.9,145.2,921,157.2,921,157.2,922.8,158.6,922.7,160.4,920.9,161.7,920.9,161.7,903.9,173.9,903.9,173.9,902.6,174.8,901.8,174.4,901.9,172.9,901.9,172.9,902.1,165.8,902.1,165.8,902.1,165.1,901.7,164.6,900.9,164.6,900.9,164.6,895.4,164.6,895.4,164.6,895.1,173.4,893.7,185.8,894.9,200],[0,102.9,15.6,102.9,29.1,100.8,38.9,100,38.9,100,38.1,96.9,38.1,96.9,38,96.3,37.5,96,36.9,96,36.9,96,36,96.1,36,96.1,35.2,96.1,34.4,95.8,33.9,95.2,33.9,95.2,27.7,88.2,27.7,88.2,26.9,87.2,26.6,85.9,26.9,84.9,26.9,84.9,29.4,77.8,29.4,77.8,29.8,76.7,30.8,76,32,75.9,32,75.9,43.6,75,43.6,75,44.8,74.9,46.1,75.4,46.9,76.4,46.9,76.4,52.6,82.8,52.6,82.8,53.4,83.8,53.7,85.1,53.4,86.1,53.4,86.1,50.7,93.9,50.7,93.9,50.4,94.5,49.8,95,49.1,95,49.1,95,48.1,95.1,48.1,95.1,47.5,95.2,47.2,95.6,47.3,96.2,47.3,96.2,48.1,99.3,48.1,99.3,61,98.2,79.1,96.2,99.8,94.9],[99.8,94.9,110,97.7,119.1,95.6,125.6,95.8,125.6,95.8,125.1,99.2,125.1,99.2,125,100,124.5,100.8,123.9,101.4,123.9,101.4,115.4,109,115.4,109,114,110.2,113.8,111.8,114.8,113.1,114.8,113.1,123.6,123.5,123.6,123.5,124.8,124.9,126.5,124.9,128.1,123.7,128.1,123.7,139.9,114,139.9,114,141.3,112.8,141.6,111.2,140.6,109.9,140.6,109.9,134.5,101.8,134.5,101.8,134,101.2,133.8,100.3,133.9,99.5,133.9,99.5,134.4,96.1,134.4,96.1,140.9,96.3,150.1,94.2,160.3,97],[160.3,97,169,98.9,176.7,99.8,182.2,100.5,182.2,100.5,182.8,97.5,182.8,97.5,182.9,97,182.6,96.6,182.1,96.5,182.1,96.5,181.2,96.4,181.2,96.4,180.5,96.3,179.9,95.8,179.6,95.2,179.6,95.2,177,87.7,177,87.7,176.6,86.7,176.9,85.4,177.7,84.6,177.7,84.6,183,78.6,183,78.6,183.7,77.7,185,77.2,186.1,77.3,186.1,77.3,197.2,78.6,197.2,78.6,198.3,78.7,199.2,79.5,199.6,80.5,199.6,80.5,202.1,87.4,202.1,87.4,202.4,88.4,202.1,89.6,201.4,90.5,201.4,90.5,195.6,97,195.6,97,195.1,97.6,194.3,97.9,193.6,97.8,193.6,97.8,192.7,97.7,192.7,97.7,192.1,97.6,191.7,98,191.6,98.5,191.6,98.5,190.9,101.5,190.9,101.5,199.5,102.5,211.4,105.8,225.5,104.5],[225.5,104.5,232.9,104.8,239.1,103.6,243.7,103.2,243.7,103.2,242.9,97.3,242.9,97.3,242.8,96.5,242.2,96,241.4,96.1,241.4,96.1,238.3,96.3,238.3,96.3,236.6,96.5,235.3,95.4,235.1,93.7,235.1,93.7,233.8,83.9,233.8,83.9,233.6,81.9,234.8,80.4,236.8,80.3,236.8,80.3,256,78.8,256,78.8,258,78.6,259.5,79.8,259.8,81.9,259.8,81.9,261.1,91.7,261.1,91.7,261.3,93.4,260.3,94.6,258.6,94.8,258.6,94.8,255.5,95,255.5,95,254.7,95.1,254.2,95.6,254.3,96.4,254.3,96.4,255.1,102.3,255.1,102.3,263,101.7,274,100.4,286.6,99.7],[286.6,99.7,296.4,97.3,305,98.5,311.1,98.5,311.6,102.1,311.4,104.5,310.5,106.6,307.2,106.1,300.7,106.6,300.8,110.4,301.5,117.5,308.1,121.6,315.8,121.6,323.5,121.6,330,117.5,330.4,110.4,330.3,106.6,323.8,106.1,320.5,106.6,319.5,104.5,319.2,102.1,319.6,98.5,325,98.5,332.6,97.3,341.3,99.8],[341.3,99.8,349.9,98.1,357.4,99.7,362.8,99.7,362.9,102.1,362.4,103.3,361,104,353.4,103,351.4,112.1,358.4,112.9,356.4,117.4,359.4,121.2,363.9,121.2,368.5,121.2,372.2,117.5,371,112.9,378.2,112.2,377.8,103.1,370,104.1,368.7,103.3,368.5,102.1,369.1,99.7,373.5,99.8,379.7,101,386.8,100],[386.8,100,392.5,100.1,397.5,99.2,401,98.8,402.2,95,400.6,93.3,397.8,91.1,391.2,85.9,395.5,74.5,403.9,73.7,412.3,72.8,418.8,83,413.4,89.5,411.1,92.2,409.9,94.3,411.8,97.7,419.2,96.9,429.4,96,441.1,94.4],[441.1,94.4,454.2,92.5,465.6,94.2,473.7,94.3,473.9,97.9,473,100.4,470.8,103.5,466.4,110,467.7,122.6,475.7,122.6,483.7,122.7,487.2,110.1,483.9,103.6,482.2,100.4,481.7,98,482.4,94.4,487.6,94.4,494.8,95.4,503,94.9],[503,94.9,516.9,97.3,529.1,98.9,537.8,100.2,537.8,100.2,537.8,94.4,537.8,94.4,537.8,93.6,537.3,93,536.6,92.9,536.6,92.9,530.7,92,530.7,92,529.5,91.9,528.7,91,528.7,89.7,528.7,89.7,528.7,83.2,528.7,83.2,528.7,82,529.5,81.3,530.7,81.5,530.7,81.5,536.2,82.3,536.2,82.3,537,82.4,537.5,82,537.5,81.2,537.5,81.2,537.5,75.4,537.5,75.4,537.5,74,538.4,73.3,539.7,73.5,539.7,73.5,544.9,74.2,544.9,74.2,546.2,74.4,547.1,75.5,547.1,76.8,547.1,76.8,547.1,82.6,547.1,82.6,547.1,83.4,547.6,83.9,548.3,84.1,548.3,84.1,553.9,84.9,553.9,84.9,555.1,85,555.9,86,555.9,87.2,555.9,87.2,555.9,93.7,555.9,93.7,555.9,94.9,555.1,95.6,553.9,95.5,553.9,95.5,548,94.6,548,94.6,547.2,94.5,546.7,94.9,546.7,95.7,546.7,95.7,546.7,101.5,546.7,101.5,551.7,102.2,558.8,103.4,566.9,104.2],[566.9,104.2,576,100.5,584.6,100.9,590.5,100.1,590.5,100.1,583.5,83,583.5,83,582.8,81.2,583.6,79.9,585.5,79.6,585.5,79.6,606,76.8,606,76.8,608,76.5,608.9,77.6,608.3,79.5,608.3,79.5,602.7,98.4,602.7,98.4,609.3,97.5,618.6,96.1,629.3,95.7],[629.3,95.7,640.5,98.6,650.5,97.8,657.5,98.2,657.5,98.2,658,92.9,658,92.9,658.1,92.1,657.7,91.6,656.9,91.6,656.9,91.6,650.1,91.2,650.1,91.2,648.6,91.1,648.3,90.3,649.3,89.1,649.3,89.1,662.6,73.8,662.6,73.8,664.1,72.1,665.8,72.2,666.9,74,666.9,74,677.2,90.8,677.2,90.8,677.9,92,677.5,92.8,676,92.7,676,92.7,669.2,92.3,669.2,92.3,668.4,92.3,667.9,92.7,667.8,93.4,667.8,93.4,667.3,98.8,667.3,98.8,671.1,99,676.5,99.7,682.6,98.9],[682.6,98.9,692.9,98,702,99.2,708.4,99.2,708.4,99.2,708.7,93.8,708.7,93.8,708.8,93.1,708.3,92.6,707.6,92.6,707.6,92.6,702,92.6,702,92.6,700.9,92.6,700.2,91.8,700.2,90.7,700.2,90.7,700.6,84.6,700.6,84.6,700.7,83.5,701.5,82.7,702.6,82.7,702.6,82.7,707.9,82.8,707.9,82.8,708.6,82.8,709.1,82.3,709.1,81.6,709.1,81.6,709.4,76.2,709.4,76.2,709.5,75,710.4,74.1,711.7,74.1,711.7,74.1,716.6,74.2,716.6,74.2,717.9,74.2,718.6,75,718.6,76.3,718.6,76.3,718.2,81.7,718.2,81.7,718.2,82.4,718.6,82.9,719.3,82.9,719.3,82.9,724.6,82.9,724.6,82.9,725.8,82.9,726.5,83.7,726.4,84.8,726.4,84.8,726,90.9,726,90.9,726,92,725.2,92.8,724,92.8,724,92.8,718.4,92.7,718.4,92.7,717.7,92.7,717.2,93.2,717.2,93.9,717.2,93.9,716.8,99.3,716.8,99.3,724,99.3,734,100.8,745.5,99.4],[745.5,99.4,750.9,100.8,755.8,100.1,759.2,100.4,759.2,100.4,754.3,84.5,754.3,84.5,753.8,82.9,754.6,81.9,756.2,82,756.2,82,774,83.5,774,83.5,775.7,83.7,776.4,84.8,775.8,86.3,775.8,86.3,769.8,101.3,769.8,101.3,773,101.6,777.5,100.6,782.4,102.6],[782.4,102.6,801.2,99.2,817.5,101.7,829.2,101.9,829.2,101.9,829.6,97.1,829.6,97.1,829.6,96.6,829.2,96.2,828.7,96.2,828.7,96.2,824,96.1,824,96.1,823,96.1,822.3,95.4,822.4,94.4,822.4,94.4,822.8,88.8,822.8,88.8,822.9,87.6,823.6,86.4,824.5,85.6,824.5,85.6,833.8,77.5,833.8,77.5,834.9,76.6,836.3,76.6,837.2,77.6,837.2,77.6,845.3,85.9,845.3,85.9,846.1,86.7,846.6,87.9,846.5,89.1,846.5,89.1,846.1,94.8,846.1,94.8,846,95.7,845.3,96.4,844.3,96.4,844.3,96.4,839.6,96.3,839.6,96.3,839,96.3,838.6,96.7,838.5,97.3,838.5,97.3,838.2,102,838.2,102,846.6,102.1,858.3,101.9,871.7,103.7],[871.7,103.7,880.4,105.2,889.2,105.7,898.2,105.4],[898.2,105.4,907.9,105.2,916.3,106,922.3,106,922.3,106,916.3,87.1,916.3,87.1,915.6,85.2,916.6,83.9,918.6,83.9,918.6,83.9,940.4,84,940.4,84,942.4,84,943.3,85.3,942.5,87.2,942.5,87.2,935.3,106,935.3,106,951,106.1,972.9,108,998,105.6]],"pair":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[0,8],[0,9],[1,9],[1,10],[2,10],[2,11],[3,11],[3,12],[4,12],[4,13],[5,13],[5,14],[6,14],[6,15],[7,15],[7,16]],"loop":[[1,-17,-16],[2,-19,-18,-1],[3,-21,-20,-2],[4,-23,-22,-3],[5,-25,-24,-4],[6,-27,-26,-5],[7,-29,-28,-6],[-31,-30,-7],[16,8],[17,18,9,-8],[19,20,10,-9],[21,22,11,-10],[23,24,12,-11],[25,26,13,-12],[27,28,14,-13],[29,30,15,-14],[31,-15]],"top":8,"box":[[6,6,150,63],[196.3,6,81,66],[321.9,6,45,87],[422,6,75,81],[551,6,60,63],[657.7,6,78,60],[771.3,6,72,63],[884.4,6,102,72],[6,108,87,87],[147.8,110.3,72,81],[258.1,126.8,78,66],[383.3,106.7,51,87],[473.2,130.4,81,63],[596.1,105.6,75,87],[712.8,107.1,45,87],[812.9,112.8,75,81],[927.4,113.9,39,81]]};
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
    bar.innerHTML = '<span class="bt-way" aria-hidden="true"><i></i></span><span class="bt-count" role="status"></span><button class="bt-again" type="button">Start over</button>';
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
