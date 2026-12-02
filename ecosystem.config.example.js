module.exports = {
  apps: [
    {
      name: 'gestionale-backend',
      script: 'backend/src/index.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
        DB_HOST: 'localhost',
        DB_PORT: '5432',
        DB_NAME: 'gestionale',
        DB_USER: 'clinica_user',
        DB_PASSWORD: process.env.DB_PASSWORD, // impostata nel .env, mai qui
      },
      error_file: '/var/log/gestionale/backend-error.log',
      out_file:   '/var/log/gestionale/backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
    },
    {
      name: 'gestionale-frontend',
      script: 'node',
      args: '/usr/local/bin/serve -s frontend/dist -l 3000',
      cwd: '/root/gestionale',
      instances: 1,
      autorestart: true,
      env: { NODE_ENV: 'production' },
    }
  ]
};
