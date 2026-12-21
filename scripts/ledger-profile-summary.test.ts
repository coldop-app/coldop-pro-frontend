import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import type {
  CompanyDispatch,
  CompanyReceive,
  TradingDocument,
} from '../src/features/trading/api.ts'
import {
  buildPartyTradeSummary,
  buildPurchaseStockMatrix,
  buildSaleStockMatrix,
  defaultLedgerTab,
  matrixGrandTotal,
} from '../src/features/trading/ledger-profile-summary.ts'

const ledgerId = 'party-1'

function document(
  overrides: Partial<TradingDocument> & Pick<TradingDocument, 'id' | 'kind'>,
): TradingDocument {
  return {
    tradingLedgerId: ledgerId,
    tradingLedgerName: 'Ramesh',
    documentNumber: 1,
    entryDate: '2026-12-20',
    remarks: null,
    status: 'posted',
    totalQuantity: 0,
    totalAmount: '0',
    journalVoucherId: null,
    linkedQuantity: 0,
    remainingQuantity: 0,
    lines: [],
    ...overrides,
  }
}

describe('ledger profile summary', () => {
  it('sums posted purchase and sale figures and ignores voided rows', () => {
    const purchases: TradingDocument[] = [
      document({
        id: 'p1',
        kind: 'entry',
        totalQuantity: 100,
        totalAmount: '8000',
        remainingQuantity: 40,
        lines: [
          {
            id: 'pl1',
            varietyName: 'Kufri',
            bagSizeName: '50 kg',
            quantity: 100,
            rate: '80',
            linkedQuantity: 60,
          },
        ],
      }),
      document({
        id: 'p2',
        kind: 'direct',
        totalQuantity: 20,
        totalAmount: '1600',
        remainingQuantity: 0,
        lines: [
          {
            id: 'pl2',
            varietyName: 'Kufri',
            bagSizeName: '50 kg',
            quantity: 20,
            rate: '80',
            linkedQuantity: 0,
          },
        ],
      }),
      document({
        id: 'p3',
        kind: 'entry',
        status: 'voided',
        totalQuantity: 10,
        totalAmount: '800',
        remainingQuantity: 10,
      }),
    ]
    const sales: TradingDocument[] = [
      document({
        id: 's1',
        kind: 'booking',
        totalQuantity: 50,
        totalAmount: '5000',
        remainingQuantity: 15,
      }),
      document({
        id: 's2',
        kind: 'direct',
        totalQuantity: 8,
        totalAmount: '900',
        remainingQuantity: 0,
      }),
    ]

    const summary = buildPartyTradeSummary(ledgerId, purchases, sales)
    assert.equal(summary.purchasedAmount, 9600)
    assert.equal(summary.soldAmount, 5900)
    assert.equal(summary.purchasedBags, 120)
    assert.equal(summary.soldBags, 58)
    assert.equal(summary.yetToReceive, 40)
    assert.equal(summary.yetToDispatch, 15)
    assert.equal(defaultLedgerTab(summary.yetToReceive, summary.yetToDispatch), 'purchase')
    assert.equal(defaultLedgerTab(0, 15), 'sale')
  })

  it('places a multi-size receive on the matching variety and size cells', () => {
    const purchases: TradingDocument[] = [
      document({
        id: 'p1',
        kind: 'entry',
        totalQuantity: 70,
        remainingQuantity: 20,
        lines: [
          {
            id: 'pl1',
            varietyName: 'Kufri',
            bagSizeName: '50 kg',
            quantity: 40,
            rate: '80',
            linkedQuantity: 30,
          },
          {
            id: 'pl2',
            varietyName: 'Kufri',
            bagSizeName: '25 kg',
            quantity: 30,
            rate: '80',
            linkedQuantity: 20,
          },
        ],
      }),
    ]
    const receives: CompanyReceive[] = [
      {
        id: 'r1',
        tradingLedgerId: ledgerId,
        tradingLedgerName: 'Ramesh',
        gatePassNumber: 12,
        entryDate: '2026-12-20',
        varietyName: 'Kufri',
        totalBags: 50,
        linkedPurchaseId: 'p1',
        linkedQuantity: 50,
        status: 'posted',
        isGradedRestock: false,
        sizeLabels: ['50 kg', '25 kg'],
        lots: [
          { sizeLabel: '50 kg', quantity: 30 },
          { sizeLabel: '25 kg', quantity: 20 },
        ],
      },
      {
        id: 'r2',
        tradingLedgerId: ledgerId,
        tradingLedgerName: 'Ramesh',
        gatePassNumber: 13,
        entryDate: '2026-12-21',
        varietyName: 'Kufri',
        totalBags: 10,
        linkedPurchaseId: null,
        linkedQuantity: 0,
        status: 'posted',
        isGradedRestock: true,
        sizeLabels: ['50 kg'],
        lots: [{ sizeLabel: '50 kg', quantity: 10 }],
      },
    ]

    const purchased = buildPurchaseStockMatrix(ledgerId, 'purchased', purchases, receives)
    const received = buildPurchaseStockMatrix(ledgerId, 'received', purchases, receives)
    const remaining = buildPurchaseStockMatrix(
      ledgerId,
      'yetToReceive',
      purchases,
      receives,
    )

    assert.equal(purchased.quantities.Kufri?.['50 kg'], 40)
    assert.equal(purchased.quantities.Kufri?.['25 kg'], 30)
    assert.equal(matrixGrandTotal(purchased), 70)
    assert.equal(received.quantities.Kufri?.['50 kg'], 30)
    assert.equal(received.quantities.Kufri?.['25 kg'], 20)
    assert.equal(matrixGrandTotal(received), 50)
    assert.equal(remaining.quantities.Kufri?.['50 kg'], 10)
    assert.equal(remaining.quantities.Kufri?.['25 kg'], 10)
    assert.equal(matrixGrandTotal(remaining), 20)
  })

  it('sums dispatched line quantities and booking remainder', () => {
    const sales: TradingDocument[] = [
      document({
        id: 's1',
        kind: 'booking',
        totalQuantity: 40,
        remainingQuantity: 10,
        lines: [
          {
            id: 'sl1',
            varietyName: 'Jyoti',
            bagSizeName: '50 kg',
            quantity: 40,
            rate: '90',
            linkedQuantity: 30,
          },
        ],
      }),
    ]
    const dispatches: CompanyDispatch[] = [
      {
        id: 'd1',
        tradingLedgerId: ledgerId,
        tradingLedgerName: 'Ramesh',
        dispatchNumber: 4,
        entryDate: '2026-12-20',
        totalBags: 30,
        linkedSaleId: 's1',
        linkedQuantity: 30,
        status: 'posted',
        varietyNames: ['Jyoti'],
        sizeLabels: ['50 kg'],
        lines: [{ varietyName: 'Jyoti', sizeLabel: '50 kg', quantityIssued: 30 }],
      },
    ]

    const booked = buildSaleStockMatrix(ledgerId, 'booked', sales, dispatches)
    const dispatched = buildSaleStockMatrix(ledgerId, 'dispatched', sales, dispatches)
    const remaining = buildSaleStockMatrix(ledgerId, 'yetToDispatch', sales, dispatches)

    assert.equal(matrixGrandTotal(booked), 40)
    assert.equal(matrixGrandTotal(dispatched), 30)
    assert.equal(matrixGrandTotal(remaining), 10)
  })
})
