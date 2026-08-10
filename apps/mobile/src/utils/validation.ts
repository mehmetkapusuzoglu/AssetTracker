import type {AssetFormData, ValidationError} from '@/types';

export type {AssetFormData, ValidationError};

export function validateAssetForm(formData: AssetFormData): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!formData.type || formData.type.trim().length === 0) {
    errors.push({field: 'type', message: 'Asset type is required'});
  }

  if (!formData.symbol || formData.symbol.trim().length === 0) {
    errors.push({field: 'symbol', message: 'Symbol is required'});
  } else if (formData.symbol.trim().length < 1) {
    errors.push({field: 'symbol', message: 'Symbol must be at least 1 character'});
  }

  if (!formData.name || formData.name.trim().length === 0) {
    errors.push({field: 'name', message: 'Name is required'});
  } else if (formData.name.trim().length < 2) {
    errors.push({field: 'name', message: 'Name must be at least 2 characters'});
  }

  const quantity = parseFloat(formData.quantity);
  if (isNaN(quantity)) {
    errors.push({field: 'quantity', message: 'Quantity must be a valid number'});
  } else if (quantity <= 0) {
    errors.push({field: 'quantity', message: 'Quantity must be greater than 0'});
  } else if (quantity > 1_000_000_000) {
    errors.push({field: 'quantity', message: 'Quantity is too large'});
  }

  const purchasePrice = parseFloat(formData.purchasePrice);
  if (isNaN(purchasePrice)) {
    errors.push({
      field: 'purchasePrice',
      message: 'Purchase price must be a valid number',
    });
  } else if (purchasePrice <= 0) {
    errors.push({
      field: 'purchasePrice',
      message: 'Purchase price must be greater than 0',
    });
  } else if (purchasePrice > 1_000_000_000) {
    errors.push({
      field: 'purchasePrice',
      message: 'Purchase price is too large',
    });
  }

  if (!formData.purchaseDate || formData.purchaseDate.trim().length === 0) {
    errors.push({field: 'purchaseDate', message: 'Purchase date is required'});
  } else {
    const purchaseDate = new Date(formData.purchaseDate);
    if (isNaN(purchaseDate.getTime())) {
      errors.push({field: 'purchaseDate', message: 'Invalid date format'});
    } else {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (purchaseDate > today) {
        errors.push({
          field: 'purchaseDate',
          message: 'Purchase date cannot be in the future',
        });
      }
      const minDate = new Date();
      minDate.setFullYear(minDate.getFullYear() - 100);
      if (purchaseDate < minDate) {
        errors.push({field: 'purchaseDate', message: 'Purchase date is too old'});
      }
    }
  }

  return errors;
}

export function getValidationErrorMessage(
  field: string,
  errors: ValidationError[],
): string | undefined {
  return errors.find(err => err.field === field)?.message;
}
