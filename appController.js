const express = require('express');
const appService = require('./appService');

const router = express.Router();

// ----------------------------------------------------------
// API endpoints
// Modify or extend these routes based on your project's needs.
router.get('/check-db-connection', async (req, res) => {
    const isConnect = await appService.testOracleConnection();
    if (isConnect) {
        res.send('connected');
    } else {
        res.send('unable to connect');
    }
});

router.get('/demotable', async (req, res) => {
    const tableContent = await appService.fetchDemotableFromDb();
    res.json({data: tableContent});
});

router.post("/initiate-demotable", async (req, res) => {
    const initiateResult = await appService.initiateDemotable();
    if (initiateResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

router.post("/insert-demotable", async (req, res) => {
    const { id, name } = req.body;
    const insertResult = await appService.insertDemotable(id, name);
    if (insertResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

router.post("/update-name-demotable", async (req, res) => {
    const { oldName, newName } = req.body;
    const updateResult = await appService.updateNameDemotable(oldName, newName);
    if (updateResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

router.get('/count-demotable', async (req, res) => {
    const tableCount = await appService.countDemotable();
    if (tableCount >= 0) {
        res.json({ 
            success: true,  
            count: tableCount
        });
    } else {
        res.status(500).json({ 
            success: false, 
            count: tableCount
        });
    }
});

router.get('/inventory', async (req, res) => {
    try {
        const { id, select } = req.body;

        // Validate the `id` parameter
        if (!id) {
            return res.status(400).json({ success: false, message: "Missing 'id' in request body." });
        }

        // Set default for `select` if undefined (default to all columns)
        const defaultSelect = {
            ID: true,
            Name: true,
            Rating: true,
            Quantity: true,
            Type: true,
            GameID: true,
            ShopName: true,
            InventoryId: true
        };

        const finalSelect = select || defaultSelect;

        // Fetch inventory
        const InventoryRes = await appService.getInventory(id, finalSelect);

        res.json({ success: true, data: InventoryRes });

    } catch (error) {
        console.error("Error fetching inventory:", error);
        res.status(500).json({ success: false, message: "Internal server error." });
    }
});


router.post("/insert-item", async (req, res) => {
    const { accountId, item } = req.body;
    const insertResult = await appService.insertItem(accountId, item);
    if (insertResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

router.delete('/inventory/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({ success: false, message: "Missing 'id' in request parameters." });
        }

        const deleteResult = await appService.deleteInventoryItem(id);

        if (deleteResult) {
            res.json({ success: true, message: "Item deleted successfully." });
        } else {
            res.status(404).json({ success: false, message: "Item not found." });
        }
    } catch (error) {
        console.error("Error deleting item:", error);
        res.status(500).json({ success: false, message: "Internal server error." });
    }
});



module.exports = router;