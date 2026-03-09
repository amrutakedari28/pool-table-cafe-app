const https = require('https');

const API_KEY = "AIzaSyC4CN6uFdtdCMAFldLfs0NQRwqH7D3ybiA";
const PROJECT_ID = "cafe-manager-3a7f2";

async function renameTable(tableId, newName) {
    const data = JSON.stringify({
        fields: {
            name: { stringValue: newName }
        }
    });

    const options = {
        hostname: 'firestore.googleapis.com',
        path: `/v1/projects/${PROJECT_ID}/databases/(default)/documents/tables/${tableId}?updateMask.fieldPaths=name&key=${API_KEY}`,
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': data.length
        }
    };

    return new Promise((resolve, reject) => {
        const req = https.request(options, (res) => {
            let responseBody = '';
            res.on('data', (chunk) => responseBody += chunk);
            res.on('end', () => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    console.log(`Successfully renamed ${tableId} to ${newName}`);
                    resolve(JSON.parse(responseBody));
                } else {
                    console.error(`Failed to rename ${tableId}:`, responseBody);
                    reject(new Error(`Status Code: ${res.statusCode}`));
                }
            });
        });

        req.on('error', (error) => reject(error));
        req.write(data);
        req.end();
    });
}

async function run() {
    try {
        console.log('Renaming tables...');
        await renameTable('s1', 'Snooker 2');
        await renameTable('s2', 'Snooker 1');
        await renameTable('p1', 'Pool 2');
        await renameTable('p2', 'Pool 1');
        await renameTable('p3', 'Pool 4');
        await renameTable('p4', 'Pool 3');
        console.log('All tables renamed successfully.');
    } catch (err) {
        console.error('Error during rename process:', err);
    }
}

run();
