export default defineBackground(() => {
  // Open Side Panel directly when clicking the NeuroRead toolbar icon
  if (browser.sidePanel?.setPanelBehavior) {
    void browser.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  }
});
