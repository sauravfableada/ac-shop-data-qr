<?php

namespace App\Http\Controllers;

use App\Models\ServiceRecord;
use App\Models\ServiceImage;
use App\Models\ServicePart;
use App\Models\AcUnit;
use App\Http\Requests\StoreServiceRequest;
use App\Http\Requests\UpdateServiceRequest;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;

class ServiceController extends Controller
{
    use ApiResponse;

    public function index(Request $request)
    {
        $query = ServiceRecord::with(['customer', 'acUnit', 'technician', 'creator']);

        if ($request->has('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->has('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('service_number', 'like', "%{$search}%")
                  ->orWhere('service_type', 'like', "%{$search}%")
                  ->orWhere('complaint', 'like', "%{$search}%")
                  ->orWhereHas('customer', function ($cq) use ($search) {
                      $cq->where('full_name', 'like', "%{$search}%");
                  });
            });
        }
        
        if ($request->filled('service_id')) {
            $query->where('id', $request->service_id);
        }

        if ($request->filled('customer_id')) {
            $query->where('customer_id', $request->customer_id);
        }

        if ($request->filled('ac_unit_id')) {
            $query->where('ac_unit_id', $request->ac_unit_id);
        }

        if ($request->filled('created_by')) {
            $query->where('created_by', $request->created_by);
        }
        
        // Removed staff filtering constraint as staff should be able to view and manage any service

        $perPage = $request->input('per_page', 20);
        $services = $query->orderBy('created_at', 'desc')->paginate($perPage);

        return $this->success([
            'data' => $services->items(),
            'meta' => [
                'current_page' => $services->currentPage(),
                'per_page' => $services->perPage(),
                'total' => $services->total(),
                'last_page' => $services->lastPage(),
            ]
        ], 'Services retrieved successfully.');
    }

    public function store(StoreServiceRequest $request)
    {
        // Auto-generate unique service number (including soft-deleted records)
        $data = $request->validated();
        $prefix = 'SRV-' . date('Y') . '-';
        $lastServiceNumber = ServiceRecord::withTrashed()
            ->where('service_number', 'like', $prefix . '%')
            ->orderByRaw('LENGTH(service_number) DESC')
            ->orderBy('service_number', 'desc')
            ->value('service_number');
        $nextNumber = $lastServiceNumber
            ? ((int) substr($lastServiceNumber, strlen($prefix))) + 1
            : 1;
        $data['service_number'] = $prefix . str_pad($nextNumber, 5, '0', STR_PAD_LEFT);

        $user = $request->user();
        $data['created_by'] = $user->id;
        $data['updated_by'] = $user->id;
        if (!$user->roles()->where('name', 'admin')->exists()) {
            $data['assign_staff'] = $user->id;
        }

        if (!empty($data['ac_unit_ids']) && is_array($data['ac_unit_ids'])) {
            $data['ac_unit_ids'] = array_values(array_map('intval', $data['ac_unit_ids']));
            $data['ac_unit_id'] = $data['ac_unit_ids'][0];
        }
        $service = ServiceRecord::create($data);
        
        if ($user->roles()->where('name', 'admin')->exists() && isset($data['assign_staff'])) {
            $staff = \App\Models\User::find($data['assign_staff']);
            if ($staff) {
                $staff->notify(new \App\Notifications\StaffAssignedNotification('Service Record', $service->service_number, '/services'));
            }
        }

        \App\Models\UserLog::create([
            'user_id' => \Illuminate\Support\Facades\Auth::id() ?? 1,
            'module' => 'Service',
            'action' => 'CREATE',
            'message' => 'Created Service Record: ' . $service->service_number
        ]);

        return $this->success($service, 'Service created successfully.', 201);
    }

    public function show(ServiceRecord $service)
    {
        $service->load(['customer', 'acUnit', 'technician', 'creator', 'parts.sparePart', 'images']);
        return $this->success($service, 'Service retrieved successfully.');
    }

    public function update(UpdateServiceRequest $request, ServiceRecord $service)
    {
        $user = $request->user();
        // Removed staff filtering constraint as staff should be able to view and manage any service

        $data = $request->validated();
        
        $user = $request->user();
        $data['updated_by'] = $user->id;
        if (!$user->roles()->where('name', 'admin')->exists()) {
            $data['assign_staff'] = $user->id;
        }

        $oldStaffId = $service->assign_staff;
        if (!empty($data['ac_unit_ids']) && is_array($data['ac_unit_ids'])) {
            $data['ac_unit_ids'] = array_values(array_map('intval', $data['ac_unit_ids']));
            $data['ac_unit_id'] = $data['ac_unit_ids'][0];
        }
        $service->update($data);

        if ($user->roles()->where('name', 'admin')->exists() && isset($data['assign_staff']) && $data['assign_staff'] != $oldStaffId) {
            $staff = \App\Models\User::find($data['assign_staff']);
            if ($staff) {
                $staff->notify(new \App\Notifications\StaffAssignedNotification('Service Record', $service->service_number, '/services'));
            }
        }

        \App\Models\UserLog::create([
            'user_id' => \Illuminate\Support\Facades\Auth::id() ?? 1,
            'module' => 'Service',
            'action' => 'UPDATE',
            'message' => 'Updated Service Record: ' . $service->service_number
        ]);

        return $this->success($service, 'Service updated successfully.');
    }

    public function destroy(ServiceRecord $service)
    {
        $user = request()->user();
        if (!$user->roles()->where('name', 'admin')->exists() && !$user->hasPermission('service.view_all')) {
            if ($service->created_by != $user->id && $service->assign_staff != $user->id) {
                return $this->error('Unauthorized to delete this Service Record', 403);
            }
        }

        $srvNum = $service->service_number;
        $service->delete();

        \App\Models\UserLog::create([
            'user_id' => \Illuminate\Support\Facades\Auth::id() ?? 1,
            'module' => 'Service',
            'action' => 'DELETE',
            'message' => 'Deleted Service Record: ' . $srvNum
        ]);

        return $this->success(null, 'Service deleted successfully.');
    }
    
    // Quick Status Update
    public function updateStatus(Request $request, ServiceRecord $service)
    {
        $request->validate([
            'status' => 'required|in:pending,assigned,in_progress,completed,cancelled'
        ]);
        $service->update(['status' => $request->status]);

        \App\Models\UserLog::create([
            'user_id' => \Illuminate\Support\Facades\Auth::id() ?? 1,
            'module' => 'Service',
            'action' => 'UPDATE',
            'message' => 'Changed Status of Service Record: ' . $service->service_number . ' to ' . strtoupper($request->status)
        ]);

        return $this->success($service, 'Status updated successfully.');
    }

    // Assign Staff
    public function assignStaff(Request $request, ServiceRecord $service)
    {
        $request->validate(['assign_staff' => 'required|exists:users,id']);
        $service->update(['assign_staff' => $request->assign_staff, 'status' => 'assigned']);
        
        $staff = \App\Models\User::find($request->assign_staff);
        if ($staff) {
            $staff->notify(new \App\Notifications\StaffAssignedNotification('Service Record', $service->service_number, '/services'));
        }

        \App\Models\UserLog::create([
            'user_id' => \Illuminate\Support\Facades\Auth::id() ?? 1,
            'module' => 'Service',
            'action' => 'UPDATE',
            'message' => 'Assigned staff ' . ($staff ? $staff->name : '') . ' to Service Record: ' . $service->service_number
        ]);
        return $this->success($service, 'Staff assigned successfully.');
    }

    // Upload Images
    public function uploadImages(Request $request, ServiceRecord $service)
    {
        $request->validate([
            'images.*' => 'required|image|mimes:jpeg,png,jpg,gif|max:5120', // 5MB max
            'type' => 'required|in:before,after,general'
        ]);

        $uploaded = [];
        if($request->hasfile('images')) {
            foreach($request->file('images') as $file) {
                $path = $file->store('services/' . $service->id, 'public');
                $uploaded[] = ServiceImage::create([
                    'service_id' => $service->id,
                    'image_path' => $path,
                    'type' => $request->type
                ]);
            }
        }

        return $this->success($uploaded, 'Images uploaded successfully.');
    }
    
    // Service Timeline (AC Unit History)
    public function acServiceHistory($id)
    {
        $history = ServiceRecord::where(function ($q) use ($id) {
            $q->where('ac_unit_id', $id)
              ->orWhereJsonContains('ac_unit_ids', (int) $id);
        })
            ->with(['technician', 'parts.sparePart', 'images', 'creator'])
            ->orderBy('service_date', 'desc')
            ->get();
            
        return $this->success($history, 'AC service history retrieved successfully.');
    }

    // Service Timeline (Customer History)
    public function customerServiceHistory($id)
    {
        $history = ServiceRecord::where('customer_id', $id)
            ->with(['acUnit', 'technician', 'parts.sparePart', 'images', 'creator'])
            ->orderBy('service_date', 'desc')
            ->get();
            
        return $this->success($history, 'Customer service history retrieved successfully.');
    }

    /**
     * Send Service Slip PDF to customer via WhatsApp Business Cloud API.
     */
    public function sendWhatsapp($id)
    {
        $token = env('WHATSAPP_TOKEN');
        $phoneId = env('WHATSAPP_PHONE_ID');

        if (!$token || !$phoneId) {
            return $this->error('WhatsApp Cloud API not configured.', 422);
        }

        $srv = ServiceRecord::with(['customer', 'acUnit', 'technician', 'creator'])->find($id);
        if (!$srv || !$srv->customer) {
            return $this->error('Service record or customer not found.', 404);
        }

        $phone = preg_replace('/[^0-9]/', '', $srv->customer->whatsapp_no ?: $srv->customer->mobile ?: '');
        if (strlen($phone) === 10) {
            $phone = '91' . $phone;
        }
        if (!$phone) {
            return $this->error('Customer phone number not found.', 422);
        }

        $pdfUrl = url('/service-slip/' . $srv->id . '/pdf');
        $sDate = $srv->service_date ? \Carbon\Carbon::parse($srv->service_date)->format('d M Y') : '';
        $caption = "*MAIMOON SALES - Service Slip*\nComplaint No: " . ($srv->service_number ?? ('#' . $srv->id))
            . "\nDate: {$sDate}"
            . "\nCustomer: " . ($srv->customer->full_name ?? '--')
            . "\nService: " . ($srv->service_type ?? '--')
            . "\nAmount: ₹" . ($srv->total_amount ?? '0.00')
            . "\nStatus: " . strtoupper($srv->status ?? '');

        $res = \Illuminate\Support\Facades\Http::timeout(20)->withToken($token)->post(
            "https://graph.facebook.com/v19.0/{$phoneId}/messages",
            [
                'messaging_product' => 'whatsapp',
                'to' => $phone,
                'type' => 'document',
                'document' => [
                    'link' => $pdfUrl,
                    'filename' => 'Service_Slip_' . ($srv->service_number ?? $srv->id) . '.pdf',
                    'caption' => $caption,
                ],
            ]
        );

        if ($res->successful()) {
            return $this->success($res->json(), 'Service Slip PDF sent on WhatsApp!');
        }

        return $this->error('WhatsApp API error: ' . (data_get($res->json(), 'error.message') ?? $res->status()), 422);
    }
}
