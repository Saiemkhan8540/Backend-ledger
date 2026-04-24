const {Router} = require('express');
const transactionController = require("../controllers/transaction.controller");
const transactionController = require("../controllers/transaction.controller");
const { authMiddleware, authSystemUserMiddleware } = require("../middleware/auth.middleware");

const transactionRoutes = Router();

/*
* - POST /api/transactions/
* - Create a new transaction
*/

transactionRoutes.post("/", authMiddleware, transactionController.createTransaction);

/*
* - POST /api/transactions/system/intial-funds
* - Create initial funds for a new account (System Transaction)
*/

transactionRoutes.post("/system/initial-funds", authSystemUserMiddleware, transactionController.createInitialFunds);

module.exports = transactionRoutes;