const transactionModel = require("../models/transaction.model");
const ledgerModel = require("../models/ledger.model");
const accountModel = require("../models/account.model");
const emailService = require("../services/email.service");
const mongoose = require("mongoose");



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


    /*
    * 1. Validate request
    */

    const { fromAccount, toAccount, amount, idempotencykey } = req.body

    if(!fromAccount || !toAccount || !amount || !idempotentkey){
        return res.status(400).json({
            message: "fromAcount, toAccount, amount and idempotenykey are required"
        })
    }

    const fromUserAccount = await accountModel.findOne({
        _id: fromAccount,
    })

    const toUserAccount = await accountModel.findOne({
        _id: toAccount,
    })
    
    if(!fromUserAccount || !touserAccount){
        return res.status(404).json({
            message: "Inavalid fromAccount or toAccount"
        })
    }



/*
* 2. Validate idempotency key
*/

const isTransactionExists = transactionModel.findOne({
    idempotencykey: idempotencykey
})

if (isTransactionAlreadyExists){
    if (isTransactionAlreadyExists.status === "COMPLETE"){
        return res.status(200).json({
            message: "Transaction already processed",
            transaction: isTransactionAlreadyExists
        })

        if (isTransactionAlreadyExists.status === "PENDING"){
            return res.status(200).json({
                message: "Transaction is still processing"
            })
        }

        if (isTransactionAlreadyExists.status === "FAILED"){
            return res.status(200).json({
                message: "Transaction processing is failed, please retry"
            })
        }

        if (isTransactionAlreadyExists.status === "REVERSED"){
            return res.status(200).json({
                message: "Transaction is reversed, please retry"
            })
        }
    }
}


/*
* 3.Check account status
*/

if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE"){
    return res.status(400).json({
        message: "Both fromAccount and toAccount must be ACTIVE to process the transaction"
    })
}


/*
* 4. Derive sender balance from ledger
*/
const balance = await fromUserAccount.getBalance()

if(balnce < amount){
    return res.status(400).json({
        message: `Insufficient balance. Current balance: ${balance}. Requested amount is ${amount}`
    })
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

await emailService.sendTranasctionEmail(req.user.email, req.user.name, amount, toUserAccount.name)

return res.status(201).json({
    message: "Transaction successful",
    transaction: Transaction
})
}

module.exports = {
    createTransaction,
    createInitialFunds
};

