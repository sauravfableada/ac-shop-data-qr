<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

use Illuminate\Database\Eloquent\SoftDeletes;

class ServiceRecord extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'created_by', 'updated_by', 'service_number', 'customer_id', 'ac_unit_id', 'ac_unit_ids', 'assign_staff', 'service_type',
        'service_date', 'complaint', 'diagnosis', 'work_performed', 'status',
        'labor_charge', 'parts_charge', 'tax', 'total_amount', 'copper_pipe_charge', 'miter_charge',
        'drain_pipe_foot', 'drain_pipe_price', 'work_type', 'city_area', 'engineer_remark', 'engineer_signature',
        'payment_status', 'payment_method', 'next_service_date', 'technician_notes', 'customer_notes',
        'is_approved', 'customer_signature', 'customer_feedback'
    ];

    protected $casts = [
        'ac_unit_ids' => 'array',
        'customer_feedback' => 'array',
    ];

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function acUnit()
    {
        return $this->belongsTo(AcUnit::class);
    }

    public function technician()
    {
        return $this->belongsTo(User::class, 'assign_staff');
    }

    public function parts()
    {
        return $this->hasMany(ServicePart::class, 'service_id');
    }

    public function images()
    {
        return $this->hasMany(ServiceImage::class, 'service_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
