import 'dotenv/config';
import app from './src/app.js';

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`TenantOS server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});