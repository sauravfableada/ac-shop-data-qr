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
                    'customer_code' => (function () {
                        $last = \App\Models\Customer::whereRaw("customer_code REGEXP '^[0-9]+$'")
                            ->orderByRaw('CAST(customer_code AS UNSIGNED) DESC')
                            ->value('customer_code');
                        return (string) ($last ? ((int) $last + 1) : 1);
                    })(),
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
        $data['images'] = $this->saveUploadedImages($request);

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
        $existingImages = $request->has('existing_images')
            ? (array) $request->input('existing_images', [])
            : ($acUnit->images ?? []);
        $data['images'] = $this->saveUploadedImages($request, $existingImages);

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

    private function saveUploadedImages(Request $request, array $existing = []): array
    {
        $paths = array_values(array_filter($existing, fn($p) => is_string($p) && $p !== ''));
        if ($request->hasFile('images')) {
            $dir = public_path('uploads/ac_units');
            if (!is_dir($dir)) {
                mkdir($dir, 0755, true);
            }
            foreach ($request->file('images') as $file) {
                if ($file && $file->isValid()) {
                    $name = uniqid('ac_', true) . '.' . ($file->getClientOriginalExtension() ?: 'jpg');
                    $file->move($dir, $name);
                    $paths[] = '/public/uploads/ac_units/' . $name;
                }
            }
        }
        return $paths;
    }

    /**
     * Extract AC Serial Number, Brand, and Model from an uploaded photo using AI.
     */
    public function extractDetails(Request $request)
    {
        $request->validate([
            'photo' => 'required|image|max:10240',
        ]);

        $file = $request->file('photo');
        $mimeType = $file->getMimeType() ?: 'image/jpeg';
        $base64 = base64_encode(file_get_contents($file->getRealPath()));

        $prompt = 'Extract the AC unit Serial Number, Brand, Model, Capacity (e.g. 1.5 Ton), AC Type (e.g. Split, Window, Cassette, Ductable, VRV), and Inverter Type (e.g. Inverter, Non-Inverter) from this image. Return ONLY valid JSON with keys: "serial_number", "brand", "model", "capacity", "ac_type", "inverter_type". Use empty string "" if any field is not clearly visible.';

        try {
            $geminiKey = env('GEMINI_API_KEY');
            $openaiKey = env('OPENAI_API_KEY');
            $groqKey = env('GROQ_API_KEY');
            $rawText = null;

            if ($geminiKey) {
                $res = \Illuminate\Support\Facades\Http::timeout(30)->post(
                    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={$geminiKey}",
                    [
                        'contents' => [[
                            'parts' => [
                                ['text' => $prompt],
                                ['inline_data' => ['mime_type' => $mimeType, 'data' => $base64]]
                            ]
                        ]]
                    ]
                );
                $rawText = data_get($res->json(), 'candidates.0.content.parts.0.text');
            } elseif ($openaiKey) {
                $res = \Illuminate\Support\Facades\Http::timeout(30)->withToken($openaiKey)->post(
                    'https://api.openai.com/v1/chat/completions',
                    [
                        'model' => 'gpt-4o-mini',
                        'messages' => [[
                            'role' => 'user',
                            'content' => [
                                ['type' => 'text', 'text' => $prompt],
                                ['type' => 'image_url', 'image_url' => ['url' => "data:{$mimeType};base64,{$base64}"]]
                            ]
                        ]],
                        'max_tokens' => 200
                    ]
                );
                $rawText = data_get($res->json(), 'choices.0.message.content');
            } elseif ($groqKey) {
                $modelsRes = \Illuminate\Support\Facades\Http::timeout(15)->withToken($groqKey)->get('https://api.groq.com/openai/v1/models');
                $modelIds = collect(data_get($modelsRes->json(), 'data', []))->pluck('id');
                $groqModel = $modelIds->first(fn($id) => str_contains($id, 'llama-4') || str_contains($id, 'vision') || str_contains($id, 'maverick') || str_contains($id, 'scout'));

                if (!$groqModel) {
                    return $this->error('No vision model available on this Groq API key. Available: ' . $modelIds->take(5)->implode(', '), 422);
                }

                $res = \Illuminate\Support\Facades\Http::timeout(30)->withToken($groqKey)->post(
                    'https://api.groq.com/openai/v1/chat/completions',
                    [
                        'model' => $groqModel,
                        'messages' => [[
                            'role' => 'user',
                            'content' => [
                                ['type' => 'text', 'text' => $prompt],
                                ['type' => 'image_url', 'image_url' => ['url' => "data:{$mimeType};base64,{$base64}"]]
                            ]
                        ]],
                        'max_tokens' => 200
                    ]
                );
                if (!$res->successful()) {
                    $errMsg = data_get($res->json(), 'error.message') ?? 'Groq API error';
                    return $this->error('AI error: ' . $errMsg, 422);
                }
                $rawText = data_get($res->json(), 'choices.0.message.content');
            } else {
                return $this->error('AI extraction is not configured. Please enter details manually.', 422);
            }

            if ($rawText && preg_match('/\{[\s\S]*\}/', $rawText, $m)) {
                $parsed = json_decode($m[0], true);
                if (is_array($parsed)) {
                    return $this->success([
                        'ac_code'       => trim((string) ($parsed['serial_number'] ?? '')),
                        'brand'         => trim((string) ($parsed['brand'] ?? '')),
                        'model'         => trim((string) ($parsed['model'] ?? '')),
                        'capacity'      => trim((string) ($parsed['capacity'] ?? '')),
                        'ac_type'       => trim((string) ($parsed['ac_type'] ?? '')),
                        'inverter_type' => trim((string) ($parsed['inverter_type'] ?? '')),
                    ], 'Details extracted successfully.');
                }
            }

            return $this->error('Could not read details from photo. Please enter manually.', 422);
        } catch (\Throwable $e) {
            return $this->error('Failed to process photo: ' . $e->getMessage(), 500);
        }
    }
}
