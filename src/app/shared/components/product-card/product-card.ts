import { Component, Input, OnChanges, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Product } from '../../../core/models/product';
import { productWhatsAppUrl } from '../../../core/models/whatsapp';
import { thumbnailUrl } from '../../../core/services/upload';
@Component({
  selector: 'app-product-card', standalone: true, imports: [CurrencyPipe, RouterLink],
  styleUrl: './product-card.scss', templateUrl: './product-card.html',
})
export class ProductCard implements OnChanges {
  @Input({ required: true }) product!: Product;
  @Input() headingLevel: 2 | 3 = 3;
  @Input() priority = false;
  readonly imageFailed = signal(false);
  readonly useOriginal = signal(false);
  ngOnChanges(): void { this.imageFailed.set(false); this.useOriginal.set(false); }
  onImageError(): void {
    if (!this.useOriginal() && this.product.imagenUrl && thumbnailUrl(this.product.imagenUrl) !== this.product.imagenUrl) this.useOriginal.set(true);
    else this.imageFailed.set(true);
  }
  imageUrl(): string { return this.product.imagenUrl ? (this.useOriginal() ? this.product.imagenUrl : thumbnailUrl(this.product.imagenUrl)) : ''; }
  whatsappUrl(): string { return productWhatsAppUrl(this.product); }
}
