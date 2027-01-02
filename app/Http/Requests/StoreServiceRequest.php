<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreServiceRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function prepareForValidation()
    {
        // Auto-populate customer_id from ac_unit_id or ac_unit_ids
        if (!$this->filled('customer_id')) {
            $acUnitIds = [];
            if ($this->filled('ac_unit_id')) {
                $acUnitIds[] = $this->ac_unit_id;
            }
            if (is_array($this->ac_unit_ids)) {
                $acUnitIds = array_merge($acUnitIds, $this->ac_unit_ids);
            }
            $acUnitIds = array_values(array_unique(array_filter($acUnitIds)));

            if (!empty($acUnitIds)) {
                $customerId = \App\Models\AcUnit::whereIn('id', $acUnitIds)
                    ->whereNotNull('customer_id')
                    ->value('customer_id');
                if ($customerId) {
                    $this->merge([
                        'customer_id' => $customerId,
                    ]);
                }
            }
        }
        
        // Map frontend fields to backend fields
        if ($this->has('work_done')) {
            $this->merge(['work_performed' => $this->work_done]);
        }
        if ($this->has('next_maintenance_date')) {
            $this->merge(['next_service_date' => $this->next_maintenance_date]);
        }
    }

    public function rules(): array
    {
        return [
            'customer_id' => 'nullable|exists:customers,id',
            'ac_unit_id' => 'required_without:ac_unit_ids|nullable|exists:ac_units,id',
            'ac_unit_ids' => 'nullable|array',
            'ac_unit_ids.*' => 'integer|exists:ac_units,id',
            'assign_staff' => 'nullable|exists:users,id',
            'service_date' => 'required|date',
            'service_type' => 'required|string|max:1000',
            'complaint' => 'nullable|string',
            'diagnosis' => 'nullable|string',
            'work_performed' => 'nullable|string',
            'status' => 'nullable|in:pending,assigned,in_progress,completed,cancelled',
            'labor_charge' => 'nullable|numeric|min:0',
            'parts_charge' => 'nullable|numeric|min:0',
            'copper_pipe_charge' => 'nullable|numeric|min:0',
            'miter_charge' => 'nullable|numeric|min:0',
            'drain_pipe_foot' => 'nullable|numeric|min:0',
            'drain_pipe_price' => 'nullable|numeric|min:0',
            'work_type' => 'nullable|string|max:100',
            'city_area' => 'nullable|string|max:255',
            'engineer_remark' => 'nullable|string',
            'engineer_signature' => 'nullable|string',
            'customer_feedback' => 'nullable|array',
            'tax' => 'nullable|numeric|min:0',
            'total_amount' => 'nullable|numeric|min:0',
            'payment_status' => 'nullable|in:unpaid,partial,paid,not_applicable',
            'payment_method' => 'nullable|string',
            'next_service_date' => 'nullable|date',
            'technician_notes' => 'nullable|string',
            'is_approved' => 'nullable|boolean',
            'customer_signature' => 'nullable|string',
        ];
    }
}
