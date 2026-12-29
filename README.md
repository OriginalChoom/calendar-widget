## Requirements

Before you start, install:
- [Node.js](https://nodejs.org/) (LTS recommended)

## 1. Download the Project

Clone the repository and move into the project folder:

```bash
git clone [https://github.com/](https://github.com/)<your-username>/<your-repo-name>.git
cd <your-repo-name>
```

## 2. Install Dependencies

Install all required packages (this creates the `node_modules` folder locally):

```bash
npm install
```

## 3. Run the App

Start the app in development/local mode:

```bash
npm start
```

## 4. Build the Windows Executable (`.exe`)

Package the app into a Windows `.exe`:

```bash
npx electron-builder --win nsis
```
