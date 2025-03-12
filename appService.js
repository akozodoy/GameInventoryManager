const oracledb = require('oracledb');
const loadEnvFile = require('./utils/envUtil');

const envVariables = loadEnvFile('./.env');

// Database configuration setup. Ensure your .env file has the required database credentials.
const dbConfig = {
    user: envVariables.ORACLE_USER,
    password: envVariables.ORACLE_PASS,
    connectString: `${envVariables.ORACLE_HOST}:${envVariables.ORACLE_PORT}/${envVariables.ORACLE_DBNAME}`,
    poolMin: 1,
    poolMax: 3,
    poolIncrement: 1,
    poolTimeout: 60
};

// initialize connection pool
async function initializeConnectionPool() {
    try {
        await oracledb.createPool(dbConfig);
        console.log('Connection pool started');
    } catch (err) {
        console.error('Initialization error: ' + err.message);
    }
}

async function closePoolAndExit() {
    console.log('\nTerminating');
    try {
        await oracledb.getPool().close(10); // 10 seconds grace period for connections to finish
        console.log('Pool closed');
        process.exit(0);
    } catch (err) {
        console.error(err.message);
        process.exit(1);
    }
}

initializeConnectionPool();

process
    .once('SIGTERM', closePoolAndExit)
    .once('SIGINT', closePoolAndExit);


// ----------------------------------------------------------
// Wrapper to manage OracleDB actions, simplifying connection handling.
async function withOracleDB(action) {
    let connection;
    try {
        connection = await oracledb.getConnection(); // Gets a connection from the default pool 
        return await action(connection);
    } catch (err) {
        console.error(err);
        throw err;
    } finally {
        if (connection) {
            try {
                await connection.close();
            } catch (err) {
                console.error(err);
            }
        }
    }
}


// ----------------------------------------------------------
// Core functions for database operations
// Modify these functions, especially the SQL queries, based on your project's requirements and design.
async function testOracleConnection() {
    return await withOracleDB(async (connection) => {
        return true;
    }).catch(() => {
        return false;
    });
}

async function fetchDemotableFromDb() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute('SELECT * FROM INVENTORY i JOIN ITEM t ON i.INVENTORYID = t.INVENTORYID WHERE i.ACCOUNTID = 1');
        return result.rows;
    }).catch(() => {
        return [];
    });
}

async function initiateDemotable() {
    return await withOracleDB(async (connection) => {
        try {
            await connection.execute(`DROP TABLE DEMOTABLE`);
        } catch(err) {
            console.log('Table might not exist, proceeding to create...');
        }

        const result = await connection.execute(`
            CREATE TABLE DEMOTABLE (
                id NUMBER PRIMARY KEY,
                name VARCHAR2(20)
            )
        `);
        return true;
    }).catch(() => {
        return false;
    });
}

async function insertDemotable(id, name) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO DEMOTABLE (id, name) VALUES (:id, :name)`,
            [id, name],
            { autoCommit: true }
        );

        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => {
        return false;
    });
}

async function updateNameDemotable(oldName, newName) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `UPDATE DEMOTABLE SET name=:newName where name=:oldName`,
            [newName, oldName],
            { autoCommit: true }
        );

        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => {
        return false;
    });
}

async function countDemotable() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute('SELECT Count(*) FROM DEMOTABLE');
        return result.rows[0][0];
    }).catch(() => {
        return -1;
    });
}

async function getInventory(id, select) {
    return await withOracleDB(async (connection) => {
        try {
            // Dynamically build the SELECT columns based on the 'select' parameter
            const columns = [];
            
            if (select.ID) columns.push("t.ID");
            if (select.Name) columns.push("t.Name");
            if (select.Rating) columns.push("t.Rating");
            if (select.Quantity) columns.push("t.Quantity");
            if (select.Type) columns.push("t.Type");
            if (select.GameID) columns.push("t.GameID");
            if (select.ShopName) columns.push("t.ShopName");
            if (select.InventoryId) columns.push("t.InventoryId");

            // Default to "*" if no columns are selected
            const selectClause = columns.length > 0 ? columns.join(", ") : "*";

            const result = await connection.execute(
                `SELECT ${selectClause} 
                 FROM INVENTORY i
                 JOIN ITEM t ON i.INVENTORYID = t.INVENTORYID
                 WHERE i.ACCOUNTID = :id`,
                [id], // Bind parameter
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            return result.rows;
        } catch (err) {
            console.error("Error fetching inventory:", err);
            return [];
        }
    });
}


async function insertItem(id, item) {
    return await withOracleDB(async (connection) => {
        try {
            const { 
                Name, 
                Rating, 
                Quantity, 
                Type, 
                GameID, 
                ShopName, 
                InventoryId 
            } = item;

            console.log(Name, Rating, Quantity, Type, GameID, ShopName, InventoryId);
             
            const result = await connection.execute(
                `INSERT INTO Item(ID, Name, Rating, Quantity, Type, GameID, ShopName, InventoryId) 
                VALUES (:id, :Name, :Rating, :Quantity, :Type, :GameID, :ShopName, :InventoryID)`,
                [id, Name, Rating, Quantity, Type, GameID, ShopName, InventoryId],
                { autoCommit: true }
            );

            return result.rowsAffected && result.rowsAffected > 0;

        } catch (error) {
            console.error("Insert Error:", error);
            return false;
        }
    }).catch(() => {
        return false;
    });
}

async function deleteInventoryItem(id) {
    try {
        const result = await withOracleDB(async (connection) => {
            return await connection.execute(
                `DELETE FROM ITEM i WHERE i.Id = :id`,
                [id],
                { autoCommit: true }
            );
        });

        return result.rowsAffected > 0;
    } catch (error) {
        console.error("Delete Error:", error);
        throw error;
    }
}


module.exports = {
    testOracleConnection,
    fetchDemotableFromDb,
    initiateDemotable, 
    insertDemotable, 
    updateNameDemotable, 
    countDemotable,
    getInventory,
    insertItem,
    deleteInventoryItem
};