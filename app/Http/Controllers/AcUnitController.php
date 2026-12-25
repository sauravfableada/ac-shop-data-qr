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

    public function markQrPrinted(Request $request)
    {
        $data = $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'integer',
        ]);

        AcUnit::whereIn('id', $data['ids'])->update(['is_qr_printed' => true]);

        return $this->success(['updated' => count($data['ids'])], 'QR print status updated.');
    }

    public function bulkCreate(Request $request)
    {
        $data = $request->validate([
            'count' => 'required|integer|min:1|max:10000',
        ]);

        $count = (int) $data['count'];
        $userId = $request->user()->id;
        $now = now();

        $result = \Illuminate\Support\Facades\DB::transaction(function () use ($count, $userId, $now) {
            $createdIds = [];
            for ($i = 0; $i < $count; $i++) {
                $unit = AcUnit::create([
                    'ac_code' => 'TMP-' . Str::uuid(),
                    'status' => 'active',
                    'created_by' => $userId,
                    'updated_by' => $userId,
                ]);
                $createdIds[] = $unit->id;
            }

            // Set Serial No (ac_code) equal to the auto-increment ID (fallback if code already exists)
            $existingCodes = AcUnit::withTrashed()
                ->whereIn('ac_code', array_map('strval', $createdIds))
                ->pluck('ac_code')
                ->flip();

            foreach ($createdIds as $id) {
                $code = (string) $id;
                if ($existingCodes->has($code)) {
                    $code = $id . '-' . Str::upper(Str::random(3));
                }
                \Illuminate\Support\Facades\DB::table('ac_units')
                    ->where('id', $id)
                    ->update(['ac_code' => $code]);
            }

            $qrRows = array_map(fn ($id) => [
                'ac_unit_id' => $id,
                'token' => (string) Str::uuid(),
                'created_at' => $now,
                'updated_at' => $now,
            ], $createdIds);

            foreach (array_chunk($qrRows, 500) as $chunk) {
                \App\Models\AcQrCode::insert($chunk);
            }

            return [
                'created' => count($createdIds),
                'from_id' => min($createdIds),
                'to_id' => max($createdIds),
            ];
        });

        return $this->success($result, "{$result['created']} QR entries created (#{$result['from_id']} to #{$result['to_id']}).");
    }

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
        $files = [];
        if ($request->hasFile('photos')) {
            $request->validate(['photos' => 'required|array|min:1', 'photos.*' => 'image|max:10240']);
            $files = $request->file('photos');
        } else {
            $request->validate(['photo' => 'required|image|max:10240']);
            $files = [$request->file('photo')];
        }

        $imagesData = [];
        foreach ($files as $file) {
            if ($file && $file->isValid()) {
                $imagesData[] = [
                    'mime'   => $file->getMimeType() ?: 'image/jpeg',
                    'base64' => base64_encode(file_get_contents($file->getRealPath())),
                ];
            }
        }

        $prompt = 'Analyze all provided AC unit images together (nameplates, stickers, barcodes). Extract: "serial_number", "brand", "model", "capacity" (e.g. "1.5 Ton"), "ac_type" (e.g. "Split", "Window", "Cassette", "Ductable", "VRV"), "inverter_type" (e.g. "Inverter", "Non-Inverter"), "star_rating", "refrigerant_type", "cooling_capacity", "power_consumption", "voltage", "manufacturing_date", "confidence" ("high"|"medium"|"low"), and "conflicts" (array of field names if different images show conflicting values, otherwise []). NEVER fabricate or guess serial_number or model; use "" if not clearly visible. Return ONLY valid JSON.';

        try {
            $geminiKey = env('GEMINI_API_KEY');
            $openaiKey = env('OPENAI_API_KEY');
            $groqKey = env('GROQ_API_KEY');
            $mistralKey = env('MISTRAL_API_KEY');
            $rawText = null;
            $errors = [];

            if (!$geminiKey && !$openaiKey && !$groqKey && !$mistralKey) {
                return $this->error('AI extraction is not configured. Please enter details manually.', 422);
            }

            if ($geminiKey && !$rawText) {
                $parts = [['text' => $prompt]];
                foreach ($imagesData as $img) {
                    $parts[] = ['inline_data' => ['mime_type' => $img['mime'], 'data' => $img['base64']]];
                }
                foreach (['gemini-3.5-flash-lite', 'gemini-3.8-flash'] as $gModel) {
                    try {
                        $res = \Illuminate\Support\Facades\Http::timeout(15)
                            ->withOptions(['curl' => [CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4]])
                            ->post(
                                "https://generativelanguage.googleapis.com/v1beta/models/{$gModel}:generateContent?key={$geminiKey}",
                                ['contents' => [['parts' => $parts]]]
                            );
                        if ($res->successful()) {
                            $rawText = data_get($res->json(), 'candidates.0.content.parts.0.text');
                            if ($rawText) break;
                        } else {
                            $errors[] = "Gemini ({$gModel}): " . (data_get($res->json(), 'error.message') ?? $res->status());
                        }
                    } catch (\Throwable $e) {
                        $errors[] = "Gemini ({$gModel}): " . $e->getMessage();
                    }
                }
            }

            if ($openaiKey && !$rawText) {
                $content = [['type' => 'text', 'text' => $prompt]];
                foreach ($imagesData as $img) {
                    $content[] = ['type' => 'image_url', 'image_url' => ['url' => "data:{$img['mime']};base64,{$img['base64']}"]];
                }
                $res = \Illuminate\Support\Facades\Http::timeout(45)->withToken($openaiKey)->post(
                    'https://api.openai.com/v1/chat/completions',
                    [
                        'model' => 'gpt-4o-mini',
                        'messages' => [['role' => 'user', 'content' => $content]],
                        'max_tokens' => 450
                    ]
                );
                if ($res->successful()) {
                    $rawText = data_get($res->json(), 'choices.0.message.content');
                } else {
                    $errors[] = 'OpenAI: ' . (data_get($res->json(), 'error.message') ?? $res->status());
                }
            }

            if ($groqKey && !$rawText) {
                $modelsRes = \Illuminate\Support\Facades\Http::timeout(15)->withToken($groqKey)->get('https://api.groq.com/openai/v1/models');
                $modelIds = collect(data_get($modelsRes->json(), 'data', []))->pluck('id');
                $groqModel = $modelIds->first(fn($id) => str_contains($id, 'llama-4') || str_contains($id, 'vision') || str_contains($id, 'maverick') || str_contains($id, 'scout'));

                if ($groqModel) {
                    $content = [['type' => 'text', 'text' => $prompt]];
                    foreach ($imagesData as $img) {
                        $content[] = ['type' => 'image_url', 'image_url' => ['url' => "data:{$img['mime']};base64,{$img['base64']}"]];
                    }
                    $res = \Illuminate\Support\Facades\Http::timeout(45)->withToken($groqKey)->post(
                        'https://api.groq.com/openai/v1/chat/completions',
                        [
                            'model' => $groqModel,
                            'messages' => [['role' => 'user', 'content' => $content]],
                            'max_tokens' => 450
                        ]
                    );
                    if ($res->successful()) {
                        $rawText = data_get($res->json(), 'choices.0.message.content');
                    } else {
                        $errors[] = 'Groq: ' . (data_get($res->json(), 'error.message') ?? $res->status());
                    }
                } else {
                    $errors[] = 'Groq: No vision model available';
                }
            }

            if ($mistralKey && !$rawText) {
                $content = [['type' => 'text', 'text' => $prompt]];
                foreach ($imagesData as $img) {
                    $content[] = ['type' => 'image_url', 'image_url' => ['url' => "data:{$img['mime']};base64,{$img['base64']}"]];
                }
                $res = \Illuminate\Support\Facades\Http::timeout(45)->withToken($mistralKey)->post(
                    'https://api.mistral.ai/v1/chat/completions',
                    [
                        'model' => 'pixtral-12b-2409',
                        'messages' => [['role' => 'user', 'content' => $content]],
                        'max_tokens' => 450
                    ]
                );
                if ($res->successful()) {
                    $rawText = data_get($res->json(), 'choices.0.message.content');
                } else {
                    $errors[] = 'Mistral: ' . (data_get($res->json(), 'error.message') ?? $res->status());
                }
            }

            if ($rawText && preg_match('/\{[\s\S]*\}/', $rawText, $m)) {
                $parsed = json_decode($m[0], true);
                if (is_array($parsed)) {
                    return $this->success([
                        'ac_code'            => trim((string) ($parsed['serial_number'] ?? '')),
                        'brand'              => trim((string) ($parsed['brand'] ?? '')),
                        'model'              => trim((string) ($parsed['model'] ?? '')),
                        'capacity'           => trim((string) ($parsed['capacity'] ?? '')),
                        'ac_type'            => trim((string) ($parsed['ac_type'] ?? '')),
                        'inverter_type'      => trim((string) ($parsed['inverter_type'] ?? '')),
                        'star_rating'        => trim((string) ($parsed['star_rating'] ?? '')),
                        'refrigerant_type'   => trim((string) ($parsed['refrigerant_type'] ?? '')),
                        'cooling_capacity'   => trim((string) ($parsed['cooling_capacity'] ?? '')),
                        'power_consumption'  => trim((string) ($parsed['power_consumption'] ?? '')),
                        'voltage'            => trim((string) ($parsed['voltage'] ?? '')),
                        'manufacturing_date' => trim((string) ($parsed['manufacturing_date'] ?? '')),
                        'confidence'         => trim((string) ($parsed['confidence'] ?? 'medium')),
                        'conflicts'          => is_array($parsed['conflicts'] ?? null) ? $parsed['conflicts'] : [],
                    ], 'AC details successfully extracted. Please review the information before saving.');
                }
            }

            if (!$rawText && !empty($errors)) {
                return $this->error('AI error: ' . implode(' | ', $errors), 422);
            }

            return $this->error('Could not read details from photo. Please enter manually.', 422);
        } catch (\Throwable $e) {
            return $this->error('Failed to process photo: ' . $e->getMessage(), 500);
        }
    }
}
