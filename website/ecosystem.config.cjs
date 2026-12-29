module.exports = {
    apps: [
        {
            name: "qasim-website",
            cwd: __dirname,
            script: "node_modules/next/dist/bin/next",
            args: "start -H 0.0.0.0 -p 3002",
            interpreter: "node",
            env: {
                NODE_ENV: "production",
                PORT: "3002",
                HOSTNAME: "0.0.0.0",
                BLOG_CONTENT_PATH: "/home/ubuntu/storage/Qasim-Kamran/Blog",
                RESEND_API_KEY: process.env.RESEND_API_KEY,
                CONTACT_FROM_EMAIL: process.env.CONTACT_FROM_EMAIL,
                CONTACT_TO_EMAIL: process.env.CONTACT_TO_EMAIL,
            },
        },
    ],
};
