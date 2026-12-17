module.exports = {
  packagerConfig: {
    asar: {
      unpack: "{python_backend.py,public/**}"
    },
    ignore: [
      /^\/renderer/,
      /^\/electron/,
      /^\/shared/,
      /^\/src/,
      /^\/tsconfig\.json$/,
      /^\/vite\.config\.ts$/,
      /^\/server\.ts$/
    ]
  },
  rebuildConfig: {},
  makers: [
    {
      name: '@electron-forge/maker-zip',
      platforms: ['darwin', 'linux', 'win32'],
    },
  ],
};
