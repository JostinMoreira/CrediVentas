import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase';
import type { Tables, TablesInsert } from '../models/database';

export type Sale = Tables<'sales'>;
export type SalePayment = Tables<'sale_payments'>;
export type SaleInput = TablesInsert<'sales'>;
export type SaleOverview = Sale & { paid_count: number; next_due: string | null; status: 'Al día' | 'Vencido' | 'Contado' };
export interface SalesOverview { rows: SaleOverview[]; total: number; summary: { total: number; credit: number; current: number; overdue: number } }

@Injectable({ providedIn: 'root' })
export class SalesService {
  private readonly db = inject(SupabaseService).client;

  async list(page: number, search: string, filter: string): Promise<SalesOverview> {
    const { data, error } = await this.db.rpc('sales_overview', { p_page: page, p_search: search, p_filter: filter });
    if (error) throw error;
    if (!data || typeof data !== 'object' || Array.isArray(data) || !Array.isArray(data['rows']) || typeof data['total'] !== 'number' || !data['summary']) throw new Error('Respuesta de ventas inválida');
    return data as unknown as SalesOverview;
  }

  async create(input: SaleInput, id: string): Promise<void> {
    const { error } = await this.db.from('sales').upsert({ ...input, id }, { onConflict: 'id' });
    if (error) throw error;
  }

  async recordPayment(sale: Sale, installmentNumber: number): Promise<void> {
    const { error } = await this.db.rpc('record_sale_payment', { p_sale_id: sale.id, p_installment: installmentNumber });
    if (error) throw error;
  }
}
