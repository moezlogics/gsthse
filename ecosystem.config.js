// PM2 — GuestHouse.com.pk on the live server (/home/guesthouse/htdocs/guesthouse.com.pk).
//
//   pm2 start ecosystem.config.js && pm2 save
//
// The website listens on 3121 (the port the domain points to); the API on
// 3122, reached only through the website's /api rewrite. Names are prefixed
// so they never clash with another site's PM2 processes on the same server.
module.exports = {
  apps: [
    {
      name: 'guesthouse-api',
      cwd: './apps/api', // the API reads apps/api/.env and serves ../../uploads
      script: 'dist/apps/api/src/main.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 3122,
      },
    },
    {
      name: 'guesthouse-web',
      cwd: './apps/web',
      // next is installed at the workspace root, not inside apps/web.
      script: '../../node_modules/next/dist/bin/next',
      args: 'start -p 3121',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 3121,
      },
    },
  ],
};
