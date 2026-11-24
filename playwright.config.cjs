module.exports = {
  testDir: './tests',
  testMatch: /consentimento-browser\.spec\.cjs/,
  timeout: 60000,
  reporter: 'list',
  use: {
    browserName: 'chromium',
    headless: true,
    viewport: {width:1440,height:900},
    trace:'retain-on-failure',
    screenshot:'only-on-failure'
  },
  projects: [{ name:'chromium', use:{browserName:'chromium'} }]
};
