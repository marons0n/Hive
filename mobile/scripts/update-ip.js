const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

try {
  // Get IP address for macOS
  const ip = execSync('ipconfig getifaddr en0', { encoding: 'utf-8' }).trim();
  
  if (!ip) {
    console.warn('\x1b[33m%s\x1b[0m', 'Could not get IP address. Make sure you are connected to Wi-Fi. Using existing .env address.');
    process.exit(0);
  }

  // Define env file path
  const envPath = path.join(__dirname, '..', '.env');
  
  // Read existing env file if it exists
  let envContent = '';
  if (fs.existsSync(envPath)) {
    envContent = fs.readFileSync(envPath, 'utf8');
  }

  // Update or append EXPO_PUBLIC_API_URL
  const newUrl = `EXPO_PUBLIC_API_URL=http://${ip}:8080`;
  const regex = /^EXPO_PUBLIC_API_URL=.*$/m;

  let newEnvContent;
  if (regex.test(envContent)) {
    newEnvContent = envContent.replace(regex, newUrl);
  } else {
    newEnvContent = envContent ? `${envContent}\n${newUrl}` : newUrl;
  }

  // Write back to .env
  fs.writeFileSync(envPath, newEnvContent);
  
  console.log('\x1b[32m%s\x1b[0m', `✓ Updated .env with IP: ${ip}`);
} catch (error) {
  console.error('\x1b[31m%s\x1b[0m', 'Failed to update IP address in .env:', error.message);
}
