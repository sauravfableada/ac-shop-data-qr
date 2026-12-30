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
        $fromDate = $request->input('from_date');
        $toDate = $request->input('to_date');
        $monthStart = $fromDate ?: date('Y-m-01', strtotime($date));
        $monthEnd = $toDate ?: date('Y-m-t', strtotime($date));

        $user = $request->user();
        $isAdmin = $user && $user->roles()->where('name', 'admin')->exists();

        $repairTypes = Master::where('type', 'service_type')
            ->where('status', 'active')
            ->orderBy('id')
            ->get(['id', 'name', 'points']);

        $engineersQuery = User::where('status', 'active')
            ->whereDoesntHave('roles', fn ($q) => $q->where('name', 'admin'))
            ->orderBy('name');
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

        $dates = DB::table('point_sheet_entries')
            ->when(!$isAdmin && $user, fn ($q) => $q->where('user_id', $user->id))
            ->when($fromDate && $toDate, fn ($q) => $q->whereBetween('sheet_date', [$fromDate, $toDate]))
            ->select(
                'sheet_date',
                DB::raw('COALESCE(SUM(CASE WHEN is_absent = 0 THEN points ELSE 0 END), 0) as total_points'),
                DB::raw('COUNT(DISTINCT CASE WHEN is_absent = 0 AND points IS NOT NULL THEN user_id END) as engineer_count')
            )
            ->groupBy('sheet_date')
            ->orderByDesc('sheet_date')
            ->get();

        return $this->success([
            'date' => $date,
            'is_admin' => $isAdmin,
            'repair_types' => $repairTypes,
            'engineers' => $engineers,
            'entries' => $entries,
            'monthly' => $monthly,
            'dates' => $dates,
        ], 'Point sheet loaded.');
    }

    public function exportAll(Request $request)
    {
        $user = $request->user();
        $isAdmin = $user && $user->roles()->where('name', 'admin')->exists();

        $repairTypes = Master::where('type', 'service_type')
            ->where('status', 'active')
            ->orderBy('id')
            ->get(['id', 'name', 'points']);

        $engineersQuery = User::where('status', 'active')
            ->whereDoesntHave('roles', fn ($q) => $q->where('name', 'admin'))
            ->orderBy('name');
        if (!$isAdmin && $user) {
            $engineersQuery->where('id', $user->id);
        }
        $engineers = $engineersQuery->get(['id', 'name']);

        $fromDate = $request->input('from_date');
        $toDate = $request->input('to_date');
        $entries = DB::table('point_sheet_entries')
            ->when(!$isAdmin && $user, fn ($q) => $q->where('user_id', $user->id))
            ->when($fromDate && $toDate, fn ($q) => $q->whereBetween('sheet_date', [$fromDate, $toDate]))
            ->orderByDesc('sheet_date')
            ->get();

        return $this->success([
            'repair_types' => $repairTypes,
            'engineers' => $engineers,
            'entries' => $entries,
        ], 'All point sheet records loaded.');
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
            DB::table('point_sheet_entries')->where('sheet_date', $date)->delete();

            foreach ($data['entries'] as $entry) {
                $isAbsent = !empty($entry['is_absent']);
                $pts = $entry['points'] ?? null;
                if (!$isAbsent && $pts === null) {
                    continue;
                }
                DB::table('point_sheet_entries')->insert([
                    'sheet_date' => $date,
                    'master_id' => $entry['master_id'],
                    'user_id' => $entry['user_id'],
                    'points' => $pts,
                    'is_absent' => $isAbsent,
                    'created_by' => $user->id,
                    'updated_at' => $now,
                    'created_at' => $now,
                ]);
            }
        });

        return $this->success([], 'Point sheet saved successfully.');
    }

    public function destroy(Request $request)
    {
        $user = $request->user();
        $isAdmin = $user && $user->roles()->where('name', 'admin')->exists();
        if (!$isAdmin) {
            return $this->error('Only admins can delete point sheets.', 403);
        }

        $date = $request->input('date');
        if (!$date) {
            return $this->error('Date is required.', 422);
        }

        DB::table('point_sheet_entries')->where('sheet_date', $date)->delete();

        return $this->success([], 'Point sheet deleted successfully.');
    }
}
