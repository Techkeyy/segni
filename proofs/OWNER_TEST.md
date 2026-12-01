# Owner test: two real QoreX accounts on qorechain-diana (2026-12-01)

Petition "Ship hybrid keys in every wallet before Q-Day", goal 2, created from QoreX by account A (`qor18m5pr5h3…8lcfu7`).

- Petition id (creation tx): `6F8C1A6B2E01217634C5D7D17D7EE7B26AA893685C5B225421B4C8C9FD87939D`
- Signature address (derived, no key): `qor16624e98e30qjhavv328chjye29xke700yp4626`
- Read it yourself: `GET https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=transfer.recipient='qor16624e98e30qjhavv328chjye29xke700yp4626'&order_by=ORDER_BY_ASC`

| # | Signer | Memo | Status in Segni | Explorer (switch to **Testnet**, top right) |
|---|---|---|---|---|
| 1 | A `qor18m5p…` | `segni:s:iszekills` | counted | [31D7FF81…](https://explore.qore.network/tx/31D7FF81C9240B87F45B09F623AB79B980408DCD1377B65AFE720A297AFCF86C?network=testnet) |
| 2 | A `qor18m5p…` | `segni:s:mike` | duplicate, counted once | [AA8996E8…](https://explore.qore.network/tx/AA8996E8CA37167AF0132CC389042C58398D601C649DF3B84AC5913DBD9BA8AD?network=testnet) |
| 3 | A `qor18m5p…` | `segni:s:john` | duplicate, counted once | [9E00DC64…](https://explore.qore.network/tx/9E00DC64AD3CCFDB87685CE9B8C820420B5A5A281B008DD5316E6E16017B4E58?network=testnet) |
| 4 | B `qor1kkt4…` | `segni:s:john` | counted | [AF7D1971…](https://explore.qore.network/tx/AF7D19710C95F32F8D4DBA5F8EBC36BD9C85A8BC9AAE4BBE728DC9D92349F89F?network=testnet) |

Result: **2 of 2 signed**, and the text matched its signed hash. Every transaction, including the creation, carries `/qorechain.pqc.v1.PQCHybridSignature` (ML-DSA-87 alongside secp256k1), checked by REST read-back. The explorer opens on Mainnet, so switch it to Testnet.
