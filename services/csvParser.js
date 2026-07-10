const Papa = require('papaparse');

/**
 * Parses a CSV buffer into an array of objects.
 * @param {Buffer} buffer - The uploaded file buffer.
 * @returns {Promise<Array<Object>>} - Array of parsed objects.
 */
function parseCSVBuffer(buffer) {
    return new Promise((resolve, reject) => {
        const csvString = buffer.toString('utf8');
        Papa.parse(csvString, {
            header: true,
            skipEmptyLines: true,
            complete: function (results) {
                if (results.errors.length > 0) {
                    console.warn('CSV parsing encountered errors:', results.errors);
                }
                resolve(results.data);
            },
            error: function (error) {
                reject(error);
            }
        });
    });
}

module.exports = {
    parseCSVBuffer
};
