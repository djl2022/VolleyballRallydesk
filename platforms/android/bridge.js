(() => {
  'use strict';
  const originalClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (!this.download || !this.href.startsWith('blob:')) return originalClick.call(this);
    const name = this.download;
    const english = document.documentElement.lang.startsWith('en');
    fetch(this.href).then(response => response.blob()).then(blob => {
      const reader = new FileReader();
      reader.onload = () => {
        const data = String(reader.result);
        RallyDeskFiles.offer(name, data.slice(data.indexOf(',') + 1), english);
      };
      reader.onerror = () => RallyDeskFiles.failed(english);
      reader.readAsDataURL(blob);
    }).catch(() => RallyDeskFiles.failed(english));
  };
})();
