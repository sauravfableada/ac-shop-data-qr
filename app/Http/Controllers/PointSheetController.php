<?php

namespace App\Http\Controllers;

use App\Models\Master;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PointSheetController extends Controller
{
    use ApiResponse;

    public function index(Request $request)
    {
        $date = $request->input('date', date('Y-m-d'));
        $monthStart = date('Y-m-01', strtotime($date));
        $monthEnd = date('Y-m-t', strtotime($date));

        $user = $request->user();
        $isAdmin = $user && $user->roles()->where('name', 'admin')->exists();

        $repairTypes = Master::where('type', 'repair_type')
            ->where('status', 'active')
            ->orderBy('id')
            ->get(['id', 'name', 'points']);

        $engineersQuery = User::where('status', 'active')->orderBy('name');
        if (!$isAdmin && $user) {
            $engineersQuery->where('id', $user->id);
        }
        $engineers = $engineersQuery->get(['id', 'name']);

        $entries = DB::table('point_sheet_entries')
            ->where('sheet_date', $date)
            ->get();

        // Monthly summary per engineer
        $monthlyRows = DB::table('point_sheet_entries')
            ->whereBetween('sheet_date', [$monthStart, $monthEnd])
            ->when(!$isAdmin && $user, fn ($q) => $q->where('user_id', $user->id))
            ->select(
                'user_id',
                DB::raw('COALESCE(SUM(CASE WHEN is_absent = 0 THEN points ELSE 0 END), 0) as total_points'),
                DB::raw('COUNT(DISTINCT CASE WHEN is_absent = 0 AND points IS NOT NULL THEN sheet_date END) as attendance')
            )
            ->groupBy('user_id')
            ->get()
            ->keyBy('user_id');

        $monthly = $engineers->map(function ($eng) use ($monthlyRows) {
            $row = $monthlyRows->get($eng->id);
            $pts = $row ? (int) $row->total_points : 0;
            $att = $row ? (int) $row->attendance : 0;
            $avg = $att > 0 ? round($pts / $att) : 0;
            $perf = $avg >= 15 ? 'Excellent' : ($avg >= 12 ? 'Good' : ($avg >= 10 ? 'Average' : 'Poor'));
            return [
                'user_id' => $eng->id,
                'name' => $eng->name,
                'points' => $pts,
                'attendance' => $att,
                'per_day_avg' => $avg,
                'performance' => $perf,
            ];
        });

        return $this->success([
            'date' => $date,
            'is_admin' => $isAdmin,
            'repair_types' => $repairTypes,
            'engineers' => $engineers,
            'entries' => $entries,
            'monthly' => $monthly,
        ], 'Point sheet loaded.');
    }

    public function save(Request $request)
    {
        $user = $request->user();
        $isAdmin = $user && $user->roles()->where('name', 'admin')->exists();
        if (!$isAdmin) {
            return $this->error('Only admins can edit the point sheet.', 403);
        }

        $data = $request->validate([
            'date' => 'required|date',
            'entries' => 'required|array',
            'entries.*.master_id' => 'required|integer',
            'entries.*.user_id' => 'required|integer',
            'entries.*.points' => 'nullable|integer',
            'entries.*.is_absent' => 'boolean',
        ]);

        $date = $data['date'];
        $now = now();

        DB::transaction(function () use ($data, $date, $user, $now) {
            foreach ($data['entries'] as $entry) {
                DB::table('point_sheet_entries')->updateOrInsert(
                    [
                        'sheet_date' => $date,
                        'master_id' => $entry['master_id'],
                        'user_id' => $entry['user_id'],
                    ],
                    [
                        'points' => $entry['points'] ?? null,
                        'is_absent' => !empty($entry['is_absent']),
                        'created_by' => $user->id,
                        'updated_at' => $now,
                        'created_at' => $now,
                    ]
                );
            }
        });

        return $this->success([], 'Point sheet saved successfully.');
    }
}
