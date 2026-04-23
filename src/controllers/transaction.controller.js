const transactionModel = require("../models/transaction.model");
const ledgerModel = require("../models/ledger.model");
const emailService = require("../services/email.service");


/*
** - Create a new transaction
* - THE 10-STEP TRANSFER FLOW:
* 1. Validate request
* 2. Validate idempotency key
* 3. Check account status
* 4. Derive sender balance from ledger
* 5. Create transaction (PENDING)
* 6. Create DEBIT ledger entry
* 7. Create CREDIT ledger entry
* 8. Mark transaction COMPLETE
* 9. Commit MongoDB session 
* 10. Send email notification
*/


async function createTransaction(req, res) {

    const { fromAccount, toAccount, amount, idempotencykey } = req.body
}

async function createInitialFunds(req, res) {
    const { toAccount, amount, idempotencykey } = req.body

    if (!toAccount || !amount || !idempotencykey) {
        return res.status(400).json({
            message: "toAccount, amount and idempotencykey are required"
        })
    }

    const toUserAccount = await accountModel.findOne({
        _id: toAccount,
    })

    if(!toUserAccount){
        return res.status(404).json({
            message: "Invalid toAccount"
        })
    }

    const fromUserAccount = await accountModel.findOne({
        name: "System",
        systemUser: true,
        user: req.user._id
    })

    if(!fromUserAccount){
        return res.status(404).json({
            message: "System user account not found"
        })
    }


let transaction;
try{


/*
* 5. Create transaction (PENDING)
*/

const session = await mongoose.startSession() 
session.startTransaction()

transaction = await transactionModel.create([ {
    fromAccount: fromAccount._id,
    toAccount,
    amount,
    idempotencykey,
    status: "PENDING"
}] , {session})[ 0 ]


const debitLedgerEntry = await ledgerModel.create([ {
    account: fromAccount._id,
    transaction: transaction._id,
    type: "DEBIT",
    amount
}], {session})

await (() => {
    return new Promise((resolve) => setTimeout(resolve, 15 * 1000))
}) ()

const creditLedgerEntry = await ledgerModel.create([ {
    account: toAccount,
    transaction: transaction._id,
    type: "CREDIT",
    amount
}], {session})

transaction[0].status = "COMPLETE"
await transaction[0].save({ session });


await session.commitTransaction()
session.endSession()
}catch(error){
    
    return res.status(500).json({
        message: "Transaction is pending due to some issue, please retry after sometime"
    })

}

}
module.exports = {
    createTransaction,
    createInitialFunds,
};

