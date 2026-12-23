import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SaleOverview, SaleInput, SalesService } from '../../../../core/services/sales';
import { ModalFocusDirective } from '../../../../shared/ui/modal-focus';

type Filter = 'Todos' | 'Al día' | 'Vencido' | 'Contado';
type SaleForm = {
  customer_name: string; product_name: string; model: string; serial_number: string;
  payment_type: 'contado' | 'credito'; payment_method: 'efectivo' | 'transferencia' | 'tarjeta' | 'otro';
  total_amount: number | null; down_payment: number | null; installment_count: number | null;
  sold_at: string; first_due_date: string; notes: string;
};
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const blankForm = (): SaleForm => ({ customer_name: '', product_name: '', model: '', serial_number: '', payment_type: 'contado', payment_method: 'efectivo', total_amount: null, down_payment: 0, installment_count: null, sold_at: today(), first_due_date: '', notes: '' });

@Component({
  selector: 'app-tv-financing',
  imports: [RouterLink, CurrencyPipe, DatePipe, FormsModule, ModalFocusDirective],
  templateUrl: './tv-financing.html',
  styleUrl: './tv-financing.scss',
})
export class TvFinancing implements OnInit {
  private readonly service = inject(SalesService);
  private readonly destroyRef = inject(DestroyRef);
  readonly sales = signal<SaleOverview[]>([]);
  readonly summary = signal({ total: 0, credit: 0, current: 0, overdue: 0 });
  readonly total = signal(0);
  readonly page = signal(0);
  private request = 0;
  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly loadError = signal('');
  readonly error = signal('');
  readonly notice = signal('');
  readonly query = signal('');
  readonly filter = signal<Filter>('Todos');
  readonly selected = signal<SaleOverview | null>(null);
  readonly showForm = signal(false);
  private draftId = crypto.randomUUID();
  readonly form = signal<SaleForm>(blankForm());
  readonly filtered = computed(() => this.sales());
  readonly overdue = computed(() => this.summary().overdue);
  readonly current = computed(() => this.summary().current);
  readonly credit = computed(() => this.summary().credit);

  constructor() { this.destroyRef.onDestroy(() => { clearTimeout(this.searchTimer); ++this.request; }); }
  ngOnInit(): void { void this.load(); }
  async load(): Promise<void> {
    const request = ++this.request;
    this.loading.set(true); this.loadError.set('');
    try {
      const result = await this.service.list(this.page(), this.query(), this.filter());
      if (request !== this.request) return;
      this.sales.set(result.rows); this.total.set(result.total); this.summary.set(result.summary);
      const selected = this.selected(); if (selected) this.selected.set(result.rows.find(sale => sale.id === selected.id) ?? null);
    } catch { if (request === this.request) this.loadError.set('No se pudieron cargar las ventas. La base de datos de ventas aún no está lista o no hay conexión.'); }
    finally { if (request === this.request) this.loading.set(false); }
  }

  paidCount(sale: SaleOverview): number { return sale.paid_count; }
  installmentAmount(sale: SaleOverview): number { return sale.installment_count ? (sale.total_amount - sale.down_payment) / sale.installment_count : 0; }
  nextDue(sale: SaleOverview): string | null { return sale.next_due; }
  status(sale: SaleOverview): Filter { return sale.status; }
  setQuery(event: Event): void { this.query.set((event.target as HTMLInputElement).value); this.page.set(0); clearTimeout(this.searchTimer); ++this.request; this.searchTimer = setTimeout(() => void this.load(), 300); }
  setFilter(filter: Filter): void { clearTimeout(this.searchTimer); this.filter.set(filter); this.page.set(0); void this.load(); }
  changePage(delta: number): void { if (!this.loading()) { this.page.update(value => Math.max(0, value + delta)); void this.load(); } }
  openForm(): void { this.draftId = crypto.randomUUID(); this.form.set(blankForm()); this.error.set(''); this.showForm.set(true); }
  closeForm(): void { if (!this.saving()) this.showForm.set(false); }

  async save(): Promise<void> {
    if (this.saving()) return;
    const value = this.form();
    if (!value.customer_name.trim() || !value.product_name.trim() || !value.sold_at || !value.total_amount || value.total_amount <= 0) {
      this.error.set('Completa cliente, producto, fecha y valor de venta.'); return;
    }
    if (value.payment_type === 'credito' && (!value.installment_count || value.installment_count < 1 || value.installment_count > 120 || !value.first_due_date || (value.down_payment ?? 0) >= value.total_amount)) {
      this.error.set('Para crédito, indica entre 1 y 120 cuotas, el primer vencimiento y una entrada menor al valor total.'); return;
    }
    if (value.payment_type === 'credito' && Math.round((value.total_amount - (value.down_payment ?? 0)) * 100) < value.installment_count!) {
      this.error.set('El saldo debe permitir al menos un centavo por cuota.'); return;
    }
    const input: SaleInput = {
      customer_name: value.customer_name.trim(), product_name: value.product_name.trim(), model: value.model.trim(), serial_number: value.serial_number.trim(),
      payment_type: value.payment_type, payment_method: value.payment_method, total_amount: value.total_amount, sold_at: value.sold_at, notes: value.notes.trim(),
      down_payment: value.payment_type === 'credito' ? (value.down_payment ?? 0) : 0,
      installment_count: value.payment_type === 'credito' ? value.installment_count! : 0,
      first_due_date: value.payment_type === 'credito' ? value.first_due_date : null,
    };
    this.saving.set(true); this.error.set('');
    try {
      await this.service.create(input, this.draftId);
      this.showForm.set(false); this.notice.set('Venta registrada.'); await this.load();
    } catch { this.error.set('No se pudo registrar la venta. Revisa los datos e inténtalo de nuevo.'); }
    finally { this.saving.set(false); }
  }

  async recordPayment(sale: SaleOverview): Promise<void> {
    const next = this.paidCount(sale) + 1;
    if (this.saving() || next > sale.installment_count || !confirm(`¿Registrar la cuota ${next} de ${sale.installment_count} de ${sale.customer_name} como pagada?`)) return;
    this.saving.set(true); this.error.set('');
    try {
      await this.service.recordPayment(sale, next);
      this.notice.set(`Cuota ${next} registrada.`); await this.load();
    } catch { this.error.set('No se pudo registrar la cuota. Actualiza la lista antes de volver a intentar.'); }
    finally { this.saving.set(false); }
  }
}
