import { Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction } from '@solana/web3.js'
import { Buffer } from 'buffer'

const memoProgram = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr')
const tokenProgram = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
const associatedTokenProgram = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL')

function writeU64(buffer: Buffer, offset: number, amount: bigint) {
  let remaining = amount
  for (let index = 0; index < 8; index += 1) {
    buffer[offset + index] = Number(remaining & 255n)
    remaining >>= 8n
  }
}

export function loadAiWallet(secret: string) {
  const values = JSON.parse(secret) as unknown
  if (!Array.isArray(values) || values.length !== 64 || values.some((value) => !Number.isInteger(value) || Number(value) < 0 || Number(value) > 255)) throw new Error('INVALID_AI_WALLET_SECRET')
  return Keypair.fromSecretKey(Uint8Array.from(values as number[]))
}

export async function signAndSendDelegatedUsdc(input: {
  rpcUrl?: string
  secret: string
  sourceTokenAccount: string
  recipientWallet: string
  mint: string
  amountBaseUnits: string
  memo: string
}) {
  const signer = loadAiWallet(input.secret)
  const connection = new Connection(input.rpcUrl ?? 'https://api.devnet.solana.com', 'confirmed')
  const mint = new PublicKey(input.mint)
  const recipient = new PublicKey(input.recipientWallet)
  const [destination] = PublicKey.findProgramAddressSync([recipient.toBuffer(), tokenProgram.toBuffer(), mint.toBuffer()], associatedTokenProgram)
  const transaction = new Transaction()
  if (!(await connection.getAccountInfo(destination, 'confirmed'))) {
    transaction.add(new TransactionInstruction({
      programId: associatedTokenProgram,
      keys: [
        { pubkey: signer.publicKey, isSigner: true, isWritable: true },
        { pubkey: destination, isSigner: false, isWritable: true },
        { pubkey: recipient, isSigner: false, isWritable: false },
        { pubkey: mint, isSigner: false, isWritable: false },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
        { pubkey: tokenProgram, isSigner: false, isWritable: false },
      ],
      data: Buffer.from([1]),
    }))
  }
  const transferData = Buffer.alloc(10)
  transferData.writeUInt8(12, 0)
  writeU64(transferData, 1, BigInt(input.amountBaseUnits))
  transferData.writeUInt8(6, 9)
  transaction.add(
    new TransactionInstruction({
      programId: tokenProgram,
      keys: [
        { pubkey: new PublicKey(input.sourceTokenAccount), isSigner: false, isWritable: true },
        { pubkey: mint, isSigner: false, isWritable: false },
        { pubkey: destination, isSigner: false, isWritable: true },
        { pubkey: signer.publicKey, isSigner: true, isWritable: false },
      ],
      data: transferData,
    }),
    new TransactionInstruction({ programId: memoProgram, keys: [{ pubkey: signer.publicKey, isSigner: true, isWritable: false }], data: Buffer.from(input.memo, 'utf8') }),
  )
  const latest = await connection.getLatestBlockhash('confirmed')
  transaction.feePayer = signer.publicKey
  transaction.recentBlockhash = latest.blockhash
  transaction.sign(signer)
  return connection.sendRawTransaction(transaction.serialize(), { skipPreflight: false, preflightCommitment: 'confirmed' })
}
