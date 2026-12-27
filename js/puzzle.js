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
  var CUT = {"key":"67c6cd","w":1061.0,"ids":["excavation","eagle-scout","boats","lessons","agents","rio","extinction","website","research","appa","dnc","corvette","firepit","belljar","keyboard","snow","friendsgiving","backpacking"],"tone":"ybrybrybrrybrybryb","sides":[[96.9,0,96.5,26.8,98.6,50.3,99.1,67,102.9,68,105.5,67.5,108.7,65.9,115.5,62.6,128.8,66.7,129.1,75.1,129.3,83.4,116.1,84.4,109.1,79.6,105.8,77.1,103.2,76.1,99.4,76.1,99.6,82.8,101.5,92,100.1,102.6],[211.2,0,209.6,10.5,212.2,19.5,212.5,26,212.5,26,230.5,16.4,230.5,16.4,232.3,15.5,233.6,16.1,233.7,18.1,233.7,18.1,234.7,39.4,234.7,39.4,234.8,41.4,233.6,42.5,231.7,42.1,231.7,42.1,213.1,38.6,213.1,38.6,213.9,55.5,217.4,79,216.2,106.1],[309.6,0,314.1,23,312.4,43.6,313.4,58.1,317.2,58.5,319.7,57.8,322.9,55.7,329.4,51.6,342.8,54.1,343.4,62.4,344,70.8,330.9,73.4,323.8,69.4,320.4,67.4,317.8,66.6,314,67.2,314.5,74.5,311.5,85.1,316.3,96.6],[440.4,0,436.7,22.2,436.1,41.9,434.9,55.8,434.9,55.8,440.7,56.3,440.7,56.3,441.5,56.3,442.1,55.8,442.1,55.1,442.1,55.1,442.8,47.7,442.8,47.7,442.9,46.1,443.8,45.8,445,46.8,445,46.8,461.2,60.8,461.2,60.8,462.9,62.3,462.8,64.2,460.8,65.4,460.8,65.4,442.4,76.7,442.4,76.7,441.1,77.6,440.3,77.1,440.4,75.5,440.4,75.5,441,68.2,441,68.2,441.1,67.4,440.6,66.8,439.8,66.7,439.8,66.7,434.1,66.3,434.1,66.3,433.5,73.3,432.3,83.1,432.4,94.4],[566.7,0,564.7,22.4,563.5,42,562.3,56,566.2,57.1,568.8,57.2,571.3,56.5,571,52.7,572.2,45.6,576.3,46.2,584.1,48,588,55.9,587.3,64.4,586.6,72.9,581.5,79.4,573.6,78.9,569.5,78.3,569.5,71,570.3,67.5,568.1,66.1,565.5,65.4,561.6,65.4,560.9,73.8,560.9,85.6,558.5,99],[655.3,0,657.4,20.6,657,38.7,657.5,51.6,657.5,51.6,663.1,51.7,663.1,51.7,663.9,51.7,664.4,51.2,664.4,50.4,664.4,50.4,664.1,43.2,664.1,43.2,664.1,41.7,664.9,41.3,666.2,42.2,666.2,42.2,683.5,54.7,683.5,54.7,685.4,56.1,685.5,57.9,683.7,59.3,683.7,59.3,667.2,71.5,667.2,71.5,665.9,72.4,665.1,72,665,70.4,665,70.4,664.8,63.2,664.8,63.2,664.8,62.5,664.2,62,663.5,61.9,663.5,61.9,657.8,61.9,657.8,61.9,658.1,70.8,658.3,83.3,658.6,97.6],[768.8,0,768.8,21.5,770.1,40.2,770.9,53.6,774.7,54.2,777.2,54,779.5,53.1,778.7,49.6,778.8,42.6,782.9,42.8,790.5,43.7,795.4,50.8,795.9,59,796.4,67.2,792.4,73.9,784.8,74.3,780.8,74.2,779.8,67.2,780.1,63.7,777.8,62.6,775.2,62.3,771.4,62.6,772,71.1,770.4,83.1,774.7,96.4],[896.7,0,895.9,21.9,898.9,40.9,899.4,54.6,899.4,54.6,905.3,54.2,905.3,54.2,906.1,54.2,906.6,53.6,906.5,52.9,906.5,52.9,906.3,46.7,906.3,46.7,906.2,45.5,907,44.6,908.3,44.5,908.3,44.5,914.9,44.1,914.9,44.1,916.1,44.1,917,44.8,917,46.1,917,46.1,917.3,51.8,917.3,51.8,917.3,52.6,917.8,53.1,918.6,53,918.6,53,924.5,52.7,924.5,52.7,925.9,52.6,926.8,53.4,926.9,54.8,926.9,54.8,927.1,60.2,927.1,60.2,927.2,61.6,926.3,62.6,924.9,62.6,924.9,62.6,919,63,919,63,918.2,63.1,917.7,63.6,917.8,64.4,917.8,64.4,918,70.1,918,70.1,918.1,71.4,917.3,72.2,916,72.3,916,72.3,909.4,72.7,909.4,72.7,908.2,72.8,907.3,72,907.3,70.8,907.3,70.8,907,64.6,907,64.6,907,63.9,906.4,63.4,905.7,63.4,905.7,63.4,899.8,63.8,899.8,63.8,900.2,73.7,904,87.5,900.8,103.5],[125.9,93.3,128.1,117.5,130.4,138.7,131.5,153.8,135.4,154.9,137.3,153.1,139.6,150,145.2,142.8,156.8,146.7,157.5,155.5,158.2,164.2,147.4,171.6,140.8,166.3,138.1,164.1,136,162.9,132.4,165.1,133.1,173.8,136.7,185.8,134,200],[251.8,104.8,250.9,115.9,250.7,125.7,250.1,132.7,252.7,133.1,254.1,132.5,256.8,130.3,262.5,124.9,266.8,120.2,272.5,121.3,279.3,122.4,279.3,132.4,271.7,136.1,278.8,139.1,277.1,149.3,270.1,151,264.1,152.5,260.6,148.2,255.8,143.3,253.3,141.3,252.1,140.8,249.4,141.5,248.2,156.1,248.5,176.8,244,200],[367.7,94.8,370,111.8,371,126.8,371.9,137.5,371.9,137.5,378,136.7,378,136.7,378.8,136.6,379.3,136,379.2,135.2,379.2,135.2,379,132,379,132,378.8,130.2,379.9,128.9,381.6,128.6,381.6,128.6,391.7,127.2,391.7,127.2,393.8,126.9,395.3,128.1,395.5,130.2,395.5,130.2,397.1,149.9,397.1,149.9,397.2,152,396,153.6,393.9,153.9,393.9,153.9,383.8,155.3,383.8,155.3,382.1,155.5,380.8,154.5,380.7,152.7,380.7,152.7,380.4,149.5,380.4,149.5,380.3,148.7,379.8,148.3,379,148.4,379,148.4,372.9,149.3,372.9,149.3,373.9,161.9,376.6,179.6,376.3,200],[493.5,104.6,492,124.4,494.8,141.3,495.9,153.5,495.9,153.5,492.6,154.1,492.6,154.1,491.8,154.3,490.9,154.1,490.3,153.7,490.3,153.7,482.2,148.1,482.2,148.1,480.8,147.2,479.3,147.5,478.2,148.9,478.2,148.9,469.3,160.9,469.3,160.9,468.1,162.4,468.3,164.1,469.6,165.2,469.6,165.2,480.2,173.3,480.2,173.3,481.5,174.3,483.1,174,484.2,172.6,484.2,172.6,491.2,164,491.2,164,491.7,163.4,492.6,162.9,493.3,162.8,493.3,162.8,496.6,162.1,496.6,162.1,497.4,171.6,496.5,185.1,501.5,200],[609.4,102,611.5,120.2,608.4,135.8,607.5,147,605,147.3,603.7,146.6,601.3,144.3,596.6,138.8,593.2,133.9,587.3,134.6,580.5,135.4,579,145.3,585.8,149.3,578.5,151.9,578.5,161.9,585.1,164,590.7,165.8,594.9,161.7,600.4,157.1,603.1,155.3,604.4,154.9,606.9,155.7,606,166.8,606,182.4,602,200],[735.3,99.1,737.6,122.5,734,142.6,733,157,733,157,728.3,156,728.3,156,727.8,155.9,727.4,155.4,727.5,154.9,727.5,154.9,727.8,150.2,727.8,150.2,727.9,149.2,727.3,148.5,726.3,148.2,726.3,148.2,720.8,147,720.8,147,719.7,146.8,718.4,147.1,717.6,147.7,717.6,147.7,709,154.6,709,154.6,708,155.4,707.9,156.7,708.8,158,708.8,158,716.1,168.3,716.1,168.3,716.8,169.3,718.1,170.1,719.2,170.3,719.2,170.3,724.7,171.5,724.7,171.5,725.7,171.7,726.4,171.2,726.4,170.2,726.4,170.2,726.7,165.6,726.7,165.6,726.8,165,727.2,164.7,727.7,164.9,727.7,164.9,732.3,165.9,732.3,165.9,731.7,174.4,732,186.5,728.3,200],[835.2,106.7,832.1,123.2,834.5,137.5,834.8,147.7,834.8,147.7,829.2,147.8,829.2,147.8,828.4,147.8,827.9,147.3,827.9,146.6,827.9,146.6,827.7,140.6,827.7,140.6,827.7,139.5,826.8,138.7,825.7,138.7,825.7,138.7,819.2,138.7,819.2,138.7,818.1,138.7,817.3,139.5,817.3,140.7,817.3,140.7,817.5,146.2,817.5,146.2,817.6,147,817.1,147.5,816.4,147.5,816.4,147.5,810.7,147.5,810.7,147.5,809.4,147.5,808.5,148.4,808.5,149.7,808.5,149.7,808.7,154.9,808.7,154.9,808.8,156.2,809.7,157.1,811,157.1,811,157.1,816.7,157.1,816.7,157.1,817.4,157.1,817.9,157.6,818,158.3,818,158.3,818.2,163.8,818.2,163.8,818.2,165,819,165.8,820.2,165.8,820.2,165.8,826.6,165.8,826.6,165.8,827.8,165.8,828.6,165,828.5,163.8,828.5,163.8,828.3,157.9,828.3,157.9,828.3,157.1,828.8,156.6,829.5,156.6,829.5,156.6,835.2,156.6,835.2,156.6,835.5,167.5,834.3,182.7,838.5,200],[961.1,101.4,963.4,114.1,960.5,125,960.2,132.8,960.2,132.8,963.4,133.2,963.4,133.2,964,133.3,964.4,133,964.4,132.4,964.4,132.4,964.4,131.4,964.4,131.4,964.5,130.6,964.9,129.9,965.6,129.6,965.6,129.6,973.3,126.1,973.3,126.1,974.4,125.6,975.7,125.8,976.7,126.5,976.7,126.5,983.5,131.6,983.5,131.6,984.5,132.3,985.1,133.6,985.1,134.8,985.1,134.8,984.6,146.6,984.6,146.6,984.6,147.8,983.8,148.9,982.8,149.4,982.8,149.4,975.7,152.6,975.7,152.6,974.7,153.1,973.3,152.9,972.3,152.2,972.3,152.2,964.9,146.7,964.9,146.7,964.3,146.2,963.9,145.4,963.9,144.7,963.9,144.7,964,143.7,964,143.7,964,143.1,963.6,142.7,963,142.6,963,142.6,959.8,142.2,959.8,142.2,959.3,156.6,956.7,176.8,957.2,200],[0,97,14.5,96.8,27,98.9,36,99.4,36,99.4,35.6,102.5,35.6,102.5,35.6,103.3,35.1,104.1,34.6,104.6,34.6,104.6,27.1,111.4,27.1,111.4,25.9,112.5,25.8,114,26.8,115.2,26.8,115.2,35.3,125,35.3,125,36.4,126.2,38,126.3,39.4,125.2,39.4,125.2,49.8,116.5,49.8,116.5,51.1,115.4,51.3,113.9,50.3,112.7,50.3,112.7,44.4,105.1,44.4,105.1,43.9,104.6,43.7,103.7,43.8,103,43.8,103,44.1,99.9,44.1,99.9,58.1,100.7,77.5,104.1,100.1,102.6],[100.1,102.6,108.6,99.5,117.1,96.5,125.9,93.3],[125.9,93.3,146.1,98,164.4,98.2,177.2,100,177.2,100,177.6,96.9,177.6,96.9,177.7,96.3,177.3,95.9,176.7,95.8,176.7,95.8,175.8,95.7,175.8,95.7,175.1,95.6,174.4,95,174.1,94.4,174.1,94.4,170.6,86.4,170.6,86.4,170.1,85.3,170.3,84,171,83.1,171,83.1,175.8,76.8,175.8,76.8,176.5,75.9,177.8,75.4,178.9,75.6,178.9,75.6,190.4,77.2,190.4,77.2,191.5,77.4,192.6,78.2,193.1,79.3,193.1,79.3,196.3,86.6,196.3,86.6,196.8,87.7,196.6,89,195.9,89.9,195.9,89.9,190.6,96.7,190.6,96.7,190.2,97.3,189.4,97.6,188.7,97.5,188.7,97.5,187.8,97.4,187.8,97.4,187.2,97.3,186.8,97.6,186.7,98.2,186.7,98.2,186.3,101.3,186.3,101.3,193.8,102.4,204.8,100.5,216.2,106.1],[216.2,106.1,227.9,105.6,239.7,105.2,251.8,104.8],[251.8,104.8,264.7,102,276.1,101.2,284.3,100.2,285.5,102.9,285.4,104.4,284,105.5,274.5,105.5,276,116.3,284.7,116.2,284.2,121.8,289.4,125.7,294.8,125,300.3,124.3,303.1,119.4,299.8,114.3,308,112.3,303.7,101.8,294.9,104.1,293,103.4,292.1,102.1,291.8,99.3,297.9,98.5,306.4,97.1,316.3,96.6],[316.3,96.6,324.6,94.2,331.9,95.5,337.2,95.3,338.7,98.8,337.2,100.7,334.7,103.2,328.7,109.2,333.9,119.6,342.2,119.3,350.4,119,355.8,108.2,350,102.6,347.6,100.3,346.2,98.5,347.8,94.9,352.7,94.7,359.7,94.8,367.7,94.8],[367.7,94.8,378.4,97.2,387.8,95.8,394.5,95.7,395.1,99.6,394.9,102.3,393.9,104.6,390.2,104.1,383,104.7,383.1,108.8,383.8,116.7,391.1,121.2,399.6,121.2,408,121.1,415.2,116.5,415.7,108.7,415.6,104.5,408.5,104,404.8,104.5,403.7,102.2,403.4,99.6,403.9,95.7,411,95.6,421,96.4,432.4,94.4],[432.4,94.4,442.3,94.9,450.6,97,456.7,98,456.7,98,455.7,101.1,455.7,101.1,455.5,101.7,455,102,454.4,101.9,454.4,101.9,453.4,101.8,453.4,101.8,452.7,101.6,451.8,101.9,451.2,102.5,451.2,102.5,444.3,109.2,444.3,109.2,443.4,110.1,443,111.4,443.3,112.5,443.3,112.5,445.3,120.1,445.3,120.1,445.6,121.2,446.5,122,447.7,122.2,447.7,122.2,459.6,124.2,459.6,124.2,460.8,124.4,462.2,123.9,463.2,123,463.2,123,469.5,116.9,469.5,116.9,470.4,116,470.8,114.7,470.5,113.6,470.5,113.6,468.3,105.3,468.3,105.3,468.1,104.7,467.5,104.1,466.8,104,466.8,104,465.8,103.8,465.8,103.8,465.2,103.7,464.9,103.3,465.1,102.7,465.1,102.7,466.1,99.5,466.1,99.5,473,100.7,482.7,102,493.5,104.6],[493.5,104.6,506.2,100.4,517.8,102.2,525.9,101.5,525.9,101.5,526.1,106.1,526.1,106.1,526.1,106.7,525.8,107.1,525.2,107.1,525.2,107.1,520.6,107.5,520.6,107.5,519.6,107.6,519,108.3,519,109.3,519,109.3,519.2,114.9,519.2,114.9,519.3,116,519.9,117.2,520.7,117.9,520.7,117.9,529.5,125.2,529.5,125.2,530.6,126.1,531.9,126,532.9,124.9,532.9,124.9,541.1,116.1,541.1,116.1,541.9,115.3,542.4,114,542.4,112.9,542.4,112.9,542.2,107.3,542.2,107.3,542.1,106.3,541.5,105.7,540.5,105.8,540.5,105.8,535.9,106.2,535.9,106.2,535.3,106.2,534.9,105.9,534.9,105.3,534.9,105.3,534.7,100.7,534.7,100.7,540.7,100.2,549.2,101.6,558.5,99],[558.5,99,566.3,98.3,573,100,577.8,100.3,578.1,103.2,577.6,104.6,575.9,105.5,566.6,103.7,564.7,114.6,573.2,116.1,571,121.4,574.9,126.2,580.3,126.5,585.8,126.9,590.1,122.6,588.5,117,597.1,116.5,596.2,105.5,586.8,106.1,585.2,105.1,584.8,103.6,585.4,100.8,591.4,101.1,599.7,103.3,609.4,102],[609.4,102,619.1,101.8,627.5,100.5,633.5,99.9,633.5,99.9,629.5,117.2,629.5,117.2,629.1,119,630,120.1,631.8,119.9,631.8,119.9,651.2,118.1,651.2,118.1,653,118,653.7,116.8,652.9,115.1,652.9,115.1,645,98.9,645,98.9,648.4,98.6,653.2,97.7,658.6,97.6],[658.6,97.6,667.4,96.2,675.1,98.3,680.6,98.4,681.3,95.5,680.9,94.1,679.3,93.1,669.8,94.1,669.2,83,677.9,82.2,676.4,76.6,680.9,72.2,686.4,72.3,691.9,72.4,695.7,77,693.3,82.5,701.9,83.7,699.7,94.7,690.4,93.3,688.6,94.2,688,95.7,688.3,98.6,700,98.8,716.4,101.8,735.3,99.1],[735.3,99.1,741.4,100.6,746.4,98.7,750.1,98.5,750.2,96.4,749.6,95.4,747.7,93.5,742.9,89.7,738.9,86.9,739.1,82.3,739.4,76.9,747.2,75.7,750.8,81.2,752.5,75.3,760.6,75.4,762.6,80.7,764.4,85.2,761.3,88.5,757.9,92.8,756.6,94.9,756.3,96,757.1,98,761.5,97.7,767.6,96.5,774.7,96.4],[774.7,96.4,781,98.2,786.7,99.3,790.7,100,790.7,100,792.2,95,792.2,95,792.4,94.4,792.1,93.8,791.4,93.7,791.4,93.7,785,92.6,785,92.6,783.6,92.4,783.4,91.6,784.6,90.6,784.6,90.6,800.2,77.7,800.2,77.7,802,76.3,803.6,76.6,804.3,78.4,804.3,78.4,810.8,95.1,810.8,95.1,811.3,96.4,810.7,97,809.3,96.8,809.3,96.8,802.9,95.7,802.9,95.7,802.2,95.6,801.6,95.9,801.4,96.6,801.4,96.6,799.9,101.6,799.9,101.6,808.7,103.1,820.7,107.1,835.2,106.7],[835.2,106.7,841.6,106.2,847.1,105.5,851.1,105.3,851.1,105.3,851.3,100,851.3,100,851.3,99.3,850.9,98.9,850.3,99,850.3,99,845.1,99.2,845.1,99.2,844,99.3,843.3,98.6,843.3,97.5,843.3,97.5,843.6,91.1,843.6,91.1,843.6,89.9,844.3,88.4,845.2,87.5,845.2,87.5,855.3,77.9,855.3,77.9,856.5,76.7,858,76.7,859.1,77.7,859.1,77.7,868.4,86.4,868.4,86.4,869.3,87.2,869.9,88.6,869.8,89.9,869.8,89.9,869.6,96.2,869.6,96.2,869.5,97.3,868.8,98.1,867.7,98.1,867.7,98.1,862.4,98.4,862.4,98.4,861.8,98.4,861.3,98.9,861.3,99.5,861.3,99.5,861.1,104.8,861.1,104.8,871,104.3,884.8,101.8,900.8,103.5],[900.8,103.5,910.4,105.6,918.5,103.8,924.4,103.6,924.4,103.6,924.1,100.5,924.1,100.5,924.1,99.8,923.7,99,923.1,98.5,923.1,98.5,915.8,91.6,915.8,91.6,914.6,90.5,914.5,89,915.5,87.9,915.5,87.9,923.9,78.4,923.9,78.4,925,77.2,926.6,77.1,928,78.3,928,78.3,938.2,87.1,938.2,87.1,939.4,88.2,939.6,89.6,938.7,90.8,938.7,90.8,932.7,98.2,932.7,98.2,932.3,98.7,932.1,99.5,932.1,100.2,932.1,100.2,932.5,103.3,932.5,103.3,939.6,103,949.7,102.9,961.1,101.4],[961.1,101.4,983.4,103.6,1003,103.9,1016.9,104.6,1016.9,104.6,1017.6,98.9,1017.6,98.9,1017.7,98.1,1017.3,97.6,1016.5,97.6,1016.5,97.6,1013.5,97.4,1013.5,97.4,1011.9,97.3,1010.9,96.1,1011.1,94.5,1011.1,94.5,1012.3,85,1012.3,85,1012.6,83,1014,81.8,1016,81.9,1016,81.9,1034.6,82.9,1034.6,82.9,1036.6,83,1037.7,84.4,1037.5,86.3,1037.5,86.3,1036.3,95.8,1036.3,95.8,1036.1,97.5,1034.8,98.5,1033.1,98.5,1033.1,98.5,1030.1,98.3,1030.1,98.3,1029.4,98.2,1028.8,98.7,1028.7,99.5,1028.7,99.5,1028,105.2,1028,105.2,1036.2,105.7,1047.8,105.9,1061,106.8]],"pair":[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[0,9],[1,9],[1,10],[2,10],[2,11],[3,11],[3,12],[4,12],[4,13],[5,13],[5,14],[6,14],[6,15],[7,15],[7,16],[8,16],[8,17]],"loop":[[1,-17],[2,-19,-18,-1],[3,-21,-20,-2],[4,-23,-22,-3],[5,-25,-24,-4],[6,-27,-26,-5],[7,-29,-28,-6],[8,-31,-30,-7],[-33,-32,-8],[17,18,9],[19,20,10,-9],[21,22,11,-10],[23,24,12,-11],[25,26,13,-12],[27,28,14,-13],[29,30,15,-14],[31,32,16,-15],[33,-16]],"top":9,"box":[[30,6,45,87],[105.9,6,99,51],[240.6,6,45,87],[348.6,6,78,81],[468.4,6,84,81],[594.5,6,45,87],[691.3,6,72,60],[801.8,6,75,63],[935.6,6,120,69],[6,132.3,117,60],[164.9,111.6,75,75],[283,130.8,81,63],[403.7,130.4,57,63],[507.5,131.8,66,63],[616.3,126.3,87,66],[741.2,106.8,51,87],[844.5,113,105,81],[990.1,111.9,63,81]]};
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
