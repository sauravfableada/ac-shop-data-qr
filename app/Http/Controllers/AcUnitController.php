<?php

namespace App\Http\Controllers;

use App\Models\AcUnit;
use App\Http\Requests\StoreAcUnitRequest;
use App\Http\Requests\UpdateAcUnitRequest;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AcUnitController extends Controller
{
    use ApiResponse;

    public function assignCustomer(Request $request, AcUnit $ac_unit)
    {
        $request->merge([
            'full_name' => trim((string) $request->input('full_name')),
            'mobile' => trim((string) $request->input('mobile')),
        ]);
        $data = $request->validate([
            'full_name' => 'required|string|max:255',
            'mobile' => ['required', 'string', 'max:20', 'regex:/^\+?[0-9][0-9\s()\-]{5,19}$/'],
        ]);

        $unit = \Illuminate\Support\Facades\DB::transaction(function () use ($request, $ac_unit, $data) {
            $unit = AcUnit::whereKey($ac_unit->id)->lockForUpdate()->firstOrFail();
            // Never replace a customer assigned by another scan or a concurrent edit.
            if (!$unit->customer_id) {
                $customer = \App\Models\Customer::firstOrCreate(['mobile' => $data['mobile']], [
                    'customer_code' => 'CUST-' . Str::uuid(),
                    'full_name' => $data['full_name'],
                    'created_by' => $request->user()->id,
                    'updated_by' => $request->user()->id,
                    'assign_staff' => $request->user()->roles()->where('name', 'admin')->exists() ? null : $request->user()->id,
                    'status' => 'active',
                ]);
                $unit->update(['customer_id' => $customer->id, 'updated_by' => $request->user()->id]);
                \App\Models\UserLog::create([
                    'user_id' => $request->user()->id,
                    'module' => 'AC Unit',
                    'action' => 'UPDATE',
                    'message' => 'Linked customer ' . $customer->full_name . ' to ' . $unit->ac_code,
                ]);
            }
            return $unit->load('customer');
        });

        return $this->success($unit, 'Customer saved for this AC unit.');
    }
    public function getNextCode()
    {
        $lastAc = AcUnit::withTrashed()->orderBy('id', 'desc')->first();
        $nextId = $lastAc ? $lastAc->id + 1 : 1;
        $code = 'AC-' . date('Y') . '-' . str_pad($nextId, 6, '0', STR_PAD_LEFT);
        
        return response()->json([
            'success' => true,
            'code' => $code
        ]);
    }

    /**
     * Display a listing of the ac units.
     */
    public function index(Request $request)
    {
        $query = AcUnit::with(['customer', 'qrCode', 'creator']);

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function($q) use ($search) {
                $q->where('ac_code', 'like', "%{$search}%")
                  ->orWhere('brand', 'like', "%{$search}%")
                  ->orWhere('model', 'like', "%{$search}%");
            });
        }

        if ($request->has('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('ac_unit_id')) {
            $query->where('id', $request->ac_unit_id);
        }

        if ($request->filled('customer_id')) {
            $query->where('customer_id', $request->customer_id);
        }

        if ($request->filled('created_by')) {
            $query->where('created_by', $request->created_by);
        }

        // Removed staff filtering constraint as staff should be able to service any AC Unit

        $query->orderBy('id', 'desc');
        
        $perPage = $request->input('per_page', 20);
        $acUnits = $query->paginate($perPage);

        return $this->success([
            'data' => $acUnits->items(),
            'meta' => [
                'current_page' => $acUnits->currentPage(),
                'per_page' => $acUnits->perPage(),
                'total' => $acUnits->total(),
                'last_page' => $acUnits->lastPage(),
            ]
        ], 'AC Units retrieved successfully.');
    }

    /**
     * Store a newly created ac unit.
     */
    public function store(StoreAcUnitRequest $request)
    {
        $data = $request->validated();
        
        $user = $request->user();
        $data['created_by'] = $user->id;
        $data['updated_by'] = $user->id;
        if (!$user->roles()->where('name', 'admin')->exists()) {
            $data['assign_staff'] = $user->id;
        }

        $acUnit = AcUnit::create($data);
        
        if ($user->roles()->where('name', 'admin')->exists() && isset($data['assign_staff'])) {
            $staff = \App\Models\User::find($data['assign_staff']);
            if ($staff) {
                $staff->notify(new \App\Notifications\StaffAssignedNotification('AC Unit', $acUnit->ac_code, '/ac-units'));
            }
        }
        
        // Generate secure QR token automatically in ac_qr_codes
        $acUnit->qrCode()->create([
            'token' => Str::uuid()->toString(),
        ]);

        \App\Models\UserLog::create([
            'user_id' => \Illuminate\Support\Facades\Auth::id() ?? 1,
            'module' => 'AC-Unit',
            'action' => 'CREATE',
            'message' => 'Created AC Unit with code: ' . $acUnit->ac_code
        ]);

        return $this->success($acUnit->load('qrCode'), 'AC Unit created successfully.', 201);
    }

    /**
     * Display the specified ac unit.
     */
    public function show(AcUnit $acUnit)
    {
        $acUnit->load(['customer', 'qrCode', 'creator']);
        return $this->success($acUnit, 'AC Unit retrieved successfully.');
    }

    /**
     * Update the specified ac unit.
     */
    public function update(UpdateAcUnitRequest $request, AcUnit $acUnit)
    {
        $user = $request->user();
        // Removed staff filtering constraint as staff should be able to service any AC Unit

        $data = $request->validated();
        $data['updated_by'] = \Illuminate\Support\Facades\Auth::id();
        
        $oldStaffId = $acUnit->assign_staff;

        $acUnit->update($data);

        $user = $request->user();
        if ($user->roles()->where('name', 'admin')->exists() && isset($data['assign_staff']) && $data['assign_staff'] != $oldStaffId) {
            $staff = \App\Models\User::find($data['assign_staff']);
            if ($staff) {
                $staff->notify(new \App\Notifications\StaffAssignedNotification('AC Unit', $acUnit->ac_code, '/ac-units'));
            }
        }

        \App\Models\UserLog::create([
            'user_id' => \Illuminate\Support\Facades\Auth::id() ?? 1,
            'module' => 'AC-Unit',
            'action' => 'UPDATE',
            'message' => 'Updated AC Unit: ' . $acUnit->ac_code
        ]);

        return $this->success($acUnit, 'AC Unit updated successfully.');
    }

    /**
     * Remove the specified ac unit.
     */
    public function destroy(AcUnit $ac_unit)
    {
        $user = request()->user();
        if (!$user->roles()->where('name', 'admin')->exists() && !$user->hasPermission('ac.view_all')) {
            if ($ac_unit->created_by != $user->id && $ac_unit->assign_staff != $user->id) {
                return $this->error('Unauthorized to delete this AC Unit', 403);
            }
        }

        $acCode = $ac_unit->ac_code;
        $ac_unit->delete();

        \App\Models\UserLog::create([
            'user_id' => \Illuminate\Support\Facades\Auth::id() ?? 1,
            'module' => 'AC-Unit',
            'action' => 'DELETE',
            'message' => 'Deleted AC Unit: ' . $acCode
        ]);

        return $this->success(null, 'AC Unit deleted successfully.');
    }
}
