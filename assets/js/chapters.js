/* Old links (chapters.html#ch12) now open the module on the Learn page (learn.html#O12). */
(() => { const m = location.hash.match(/^#ch(\d+)$/); location.replace('learn.html' + (m ? '#O' + m[1] : '')); })();
