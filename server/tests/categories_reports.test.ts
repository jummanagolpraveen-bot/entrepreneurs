import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createUserWithShop, makeTestApp } from './helpers.js';

describe('Custom Expense Categories, Expense Edit, & Reports API', () => {
  it('seeds default categories, prevents duplicates (CATEGORY_EXISTS), and enforces reassignTo on delete (CATEGORY_IN_USE)', async () => {
    const { app } = makeTestApp();
    const { token } = await createUserWithShop(app);

    const listRes = await request(app)
      .get('/api/expense-categories')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.categories).toHaveLength(7);

    // Create custom category
    const createRes = await request(app)
      .post('/api/expense-categories')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Packaging', color: '#6D28D9' });
    expect(createRes.status).toBe(201);
    const pkgId = createRes.body.category.id;

    // Duplicate case-insensitive rejected
    const dupRes = await request(app)
      .post('/api/expense-categories')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'packaging', color: '#0E6B57' });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('CATEGORY_EXISTS');

    // Create expense in Packaging
    const expRes = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        label: 'Carry bags',
        amount: 2500,
        categoryId: pkgId,
        date: '2026-12-03',
      });
    expect(expRes.status).toBe(201);
    expect(expRes.body.expense.category).toBe('Packaging');
    expect(expRes.body.expense.categoryId).toBe(pkgId);

    // Rename & recolor category
    const patchCat = await request(app)
      .patch(`/api/expense-categories/${pkgId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Bags & Boxes', color: '#C2410C' });
    expect(patchCat.status).toBe(200);

    // Delete without reassignTo fails with CATEGORY_IN_USE
    const delFail = await request(app)
      .delete(`/api/expense-categories/${pkgId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delFail.status).toBe(409);
    expect(delFail.body.error.code).toBe('CATEGORY_IN_USE');

    // Delete with reassignTo moves expense to Other
    const otherCat = listRes.body.categories.find(
      (c: { systemKey: string }) => c.systemKey === 'other',
    );
    const delOk = await request(app)
      .delete(`/api/expense-categories/${pkgId}?reassignTo=${otherCat.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delOk.status).toBe(204);

    // Verify expense was reassigned and can be edited
    const expList = await request(app)
      .get('/api/expenses')
      .set('Authorization', `Bearer ${token}`);
    expect(expList.body.expenses[0].categoryId).toBe(otherCat.id);

    const editExp = await request(app)
      .patch(`/api/expenses/${expRes.body.expense.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ label: 'Updated carry bags', amount: 3000 });
    expect(editExp.status).toBe(200);
    expect(editExp.body.expense.label).toBe('Updated carry bags');
    expect(editExp.body.expense.amount).toBe(3000);
  });

  it('computes monthly summary and yearly report with moneyIn and moneyOut', async () => {
    const { app } = makeTestApp();
    const { token } = await createUserWithShop(app);

    // Add expenses in Dec 2026, Nov 2026, and Dec 2025
    await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ label: 'Dec Rent', amount: 20000, category: 'Rent', date: '2026-12-01' });

    await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ label: 'Dec Power', amount: 5000, category: 'Electricity', date: '2026-12-02' });

    await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ label: 'Nov Rent', amount: 18000, category: 'Rent', date: '2026-11-01' });

    await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ label: 'Last year', amount: 10000, category: 'Rent', date: '2025-12-01' });

    // Create & pay an invoice (paidAt is today in 2026-12)
    const inv = await request(app)
      .post('/api/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'Ananya', amount: 40000, dueDate: '2026-12-01' });
    await request(app)
      .patch(`/api/invoices/${inv.body.invoice.id}/pay`)
      .set('Authorization', `Bearer ${token}`);

    const summaryRes = await request(app)
      .get('/api/expenses/summary?month=2026-12')
      .set('Authorization', `Bearer ${token}`);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.month).toBe('2026-12');
    expect(summaryRes.body.total).toBe(25000);
    expect(summaryRes.body.count).toBe(2);
    expect(summaryRes.body.previousMonthTotal).toBe(18000);
    expect(summaryRes.body.byCategory).toHaveLength(2);
    expect(summaryRes.body.byCategory[0].percent).toBe(80);

    const yearlyRes = await request(app)
      .get('/api/reports/yearly?year=2026')
      .set('Authorization', `Bearer ${token}`);
    expect(yearlyRes.status).toBe(200);
    expect(yearlyRes.body.year).toBe('2026');
    expect(yearlyRes.body.months).toHaveLength(12);
    expect(yearlyRes.body.totals.moneyOut).toBe(43000);
    expect(yearlyRes.body.totals.moneyIn).toBe(40000);
    expect(yearlyRes.body.totals.net).toBe(-3000);
    expect(yearlyRes.body.totals.highestOutMonth).toBe('2026-12');
    expect(yearlyRes.body.previousYearMoneyOut).toBe(10000);
  });
});
