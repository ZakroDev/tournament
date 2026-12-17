# New Year Poker Championship website

A static, informational site for the tournament: countdown, details, blind structure, prizes, a "Learn to play" tutorial and an FAQ. It has no backend and no build step.

## Update the tournament details

Every date, number, prize and FAQ answer comes from **`js/config.js`**. Edit that file, save, and refresh the page.

The values in it now are placeholders. Replace them before publishing, especially:

- `start` is the start time with the venue's UTC offset, for example `2027-01-10T18:00:00+04:00`. While it is `null` the site shows "Date to be announced" and hides the countdown.

After changing the config, refresh with **Ctrl+F5** so the browser doesn't keep the old copy.
- `venue` and `address`
- `currency`, `buyIn` and `guarantee`
- `blinds` and `payouts`
- `registrationNote`

## Preview locally

Double-click `index.html` to open it in Chrome, Edge or Firefox.

## Publish

Upload the folder (`index.html`, `css/`, `js/`, `assets/`) to any static host, for example:

- **Netlify Drop**: drag the folder onto https://app.netlify.com/drop
- **GitHub Pages**: push this repo and enable Pages in the repository settings
- Any regular web hosting: upload the files over FTP

## Files

```
index.html          page structure
css/style.css       green felt theme
js/config.js        tournament settings (edit this one)
js/main.js          countdown, tables, tutorial, calendar export
assets/favicon.svg  browser tab icon
```
