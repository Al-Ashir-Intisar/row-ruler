# Row Ruler

A Chrome extension that puts a reading ruler on top of the page you're viewing, so you can keep your place in tiny spreadsheet rows. It floats above the site's own PDF viewer, including Chrome's.

![The ruler highlighting one row of a stock report](store/screenshot-1-highlight.png)

## Install from this repo

1. Download the code (**Code > Download ZIP**) and extract it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder that contains `manifest.json`.

To use it on PDFs saved on your computer, open the extension's **Details** and turn on **Allow access to file URLs**.

## Use

| Action | What it does |
|---|---|
| Click the icon, or Alt + R | Turns the ruler on or off |
| Drag the left tab | Moves the ruler |
| Click the left tab | Picks the ruler up so it follows the mouse; click again to pin it |
| Drag the two right tabs | Moves the top or bottom edge |
| Drag the top tab | Moves the column line |
| Click **?** in the control bar | Shows every shortcut and mouse action |
| Alt + Up / Alt + Down | Moves the ruler by its own height |

## Privacy

Row Ruler collects no data. See the [privacy policy](https://al-ashir-intisar.github.io/row-ruler/privacy-policy.html).

## Files

- `manifest.json`, `background.js`, `ruler.js`, `icons/`: the extension
- `docs/`: the privacy policy page, served by GitHub Pages
- `store/`: Chrome Web Store text and images

## License

[MIT](LICENSE)
