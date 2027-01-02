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

    private function getMergedEntries($repairTypes, $fromDate = null, $toDate = null, $onlyUserId = null)
    {
        $manual = DB::table('point_sheet_entries')
            ->when($onlyUserId, fn ($q) => $q->where('user_id', $onlyUserId))
            ->when($fromDate && $toDate, fn ($q) => $q->whereBetween('sheet_date', [$fromDate, $toDate]))
            ->get();

        $map = [];
        $manualKeys = [];
        foreach ($manual as $m) {
            $k = "{$m->sheet_date}_{$m->master_id}_{$m->user_id}";
            $map[$k] = $m;
            $manualKeys[$k] = true;
        }

        $masterByName = [];
        foreach ($repairTypes as $rt) {
            $masterByName[strtolower(trim($rt->name))] = $rt;
        }

        $services = DB::table('service_records')
            ->whereNull('deleted_at')
            ->whereRaw('LOWER(status) = ?', ['completed'])
            ->when($fromDate && $toDate, fn ($q) => $q->whereBetween('service_date', [$fromDate, $toDate]))
            ->when($onlyUserId, fn ($q) => $q->where('created_by', $onlyUserId))
            ->get(['service_date', 'service_type', 'copper_pipe_charge', 'created_by', 'ac_unit_ids']);

        foreach ($services as $srv) {
            $uId = $srv->created_by;
            if (!$uId || !$srv->service_date || !$srv->service_type) continue;
            $dt = substr((string) $srv->service_date, 0, 10);
            $acCount = (is_array($srv->ac_unit_ids) && count($srv->ac_unit_ids) > 0) ? count($srv->ac_unit_ids) : 1;
            $types = array_filter(array_map('trim', explode(',', $srv->service_type)));
            foreach ($types as $tName) {
                $rt = $masterByName[strtolower($tName)] ?? null;
                if (!$rt) continue;
                $key = "{$dt}_{$rt->id}_{$uId}";
                if (isset($manualKeys[$key])) {
                    continue;
                }
                $pts = (int) ($rt->points ?? 0) * $acCount;
                if (!isset($map[$key])) {
                    $map[$key] = (object) [
                        'sheet_date' => $dt,
                        'master_id' => $rt->id,
                        'user_id' => $uId,
                        'points' => $pts,
                        'is_absent' => false,
                    ];
                } else {
                    $map[$key]->points += $pts;
                }
            }

            // Copper Piping: 1 point per 10 Copper Pipe Foot
            $copperFoot = (float) ($srv->copper_pipe_charge ?? 0);
            if ($copperFoot >= 10) {
                $copperRt = $masterByName['copper piping'] ?? null;
                if ($copperRt) {
                    $cKey = "{$dt}_{$copperRt->id}_{$uId}";
                    if (!isset($manualKeys[$cKey])) {
                        $cPts = (int) floor($copperFoot / 10);
                        if (!isset($map[$cKey])) {
                            $map[$cKey] = (object) [
                                'sheet_date' => $dt,
                                'master_id' => $copperRt->id,
                                'user_id' => $uId,
                                'points' => $cPts,
                                'is_absent' => false,
                            ];
                        } else {
                            $map[$cKey]->points += $cPts;
                        }
                    }
                }
            }
        }

        return collect(array_values($map));
    }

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

        $staticRows = collect([
            (object) ['id' => 900001, 'name' => 'Timing', 'points' => 1],
            (object) ['id' => 900002, 'name' => 'Uniform', 'points' => 1],
            (object) ['id' => 900003, 'name' => 'Behaviour', 'points' => 1],
        ]);
        $repairTypes = $repairTypes->concat($staticRows)->values();

        $engineersQuery = User::where('status', 'active')
            ->whereDoesntHave('roles', fn ($q) => $q->where('name', 'admin'))
            ->orderBy('name');
        if (!$isAdmin && $user) {
            $engineersQuery->where('id', $user->id);
        }
        $engineers = $engineersQuery->get(['id', 'name']);

        $onlyUserId = (!$isAdmin && $user) ? $user->id : null;
        $allMerged = $this->getMergedEntries($repairTypes, $fromDate, $toDate, $onlyUserId);

        $entries = $this->getMergedEntries($repairTypes, $date, $date, $onlyUserId);

        if (!$isAdmin) {
            $threePtIds = $repairTypes->filter(fn ($rt) => (int) ($rt->points ?? 0) === 3)->pluck('id')->all();
            if (!empty($threePtIds)) {
                $breakdownId = 900100;
                $addedBreakdown = false;
                $groupedTypes = collect();
                foreach ($repairTypes as $rt) {
                    if (in_array($rt->id, $threePtIds)) {
                        if (!$addedBreakdown) {
                            $groupedTypes->push((object) ['id' => $breakdownId, 'name' => 'Breakdown Call', 'points' => 3]);
                            $addedBreakdown = true;
                        }
                    } else {
                        $groupedTypes->push($rt);
                    }
                }
                $repairTypes = $groupedTypes->values();

                $groupedEntries = [];
                foreach ($entries as $e) {
                    $mId = in_array($e->master_id, $threePtIds) ? $breakdownId : $e->master_id;
                    $gKey = "{$e->sheet_date}_{$mId}_{$e->user_id}";
                    if (!isset($groupedEntries[$gKey])) {
                        $groupedEntries[$gKey] = (object) [
                            'sheet_date' => $e->sheet_date,
                            'master_id' => $mId,
                            'user_id' => $e->user_id,
                            'points' => $e->points,
                            'is_absent' => $e->is_absent,
                        ];
                    } else {
                        $groupedEntries[$gKey]->points = (int) ($groupedEntries[$gKey]->points ?? 0) + (int) ($e->points ?? 0);
                    }
                }
                $entries = collect(array_values($groupedEntries));
            }
        }

        // Monthly summary per engineer
        $monthlyRows = $allMerged
            ->whereBetween('sheet_date', [$monthStart, $monthEnd])
            ->groupBy('user_id')
            ->map(function ($rows, $uId) {
                $pts = $rows->where('is_absent', false)->sum(fn ($r) => (int) ($r->points ?? 0));
                $att = $rows->where('is_absent', false)->filter(fn ($r) => $r->points !== null)->pluck('sheet_date')->unique()->count();
                return (object) [
                    'user_id' => $uId,
                    'total_points' => $pts,
                    'attendance' => $att,
                ];
            });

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

        $dates = $allMerged
            ->groupBy('sheet_date')
            ->map(function ($rows, $dt) {
                return [
                    'sheet_date' => $dt,
                    'total_points' => $rows->where('is_absent', false)->sum(fn ($r) => (int) ($r->points ?? 0)),
                    'engineer_count' => $rows->where('is_absent', false)->filter(fn ($r) => $r->points !== null)->pluck('user_id')->unique()->count(),
                ];
            })
            ->sortByDesc('sheet_date')
            ->values();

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

        $staticRows = collect([
            (object) ['id' => 900001, 'name' => 'Timing', 'points' => 1],
            (object) ['id' => 900002, 'name' => 'Uniform', 'points' => 1],
            (object) ['id' => 900003, 'name' => 'Behaviour', 'points' => 1],
        ]);
        $repairTypes = $repairTypes->concat($staticRows)->values();

        $engineersQuery = User::where('status', 'active')
            ->whereDoesntHave('roles', fn ($q) => $q->where('name', 'admin'))
            ->orderBy('name');
        if (!$isAdmin && $user) {
            $engineersQuery->where('id', $user->id);
        }
        $engineers = $engineersQuery->get(['id', 'name']);

        $fromDate = $request->input('from_date');
        $toDate = $request->input('to_date');
        $onlyUserId = (!$isAdmin && $user) ? $user->id : null;
        $entries = $this->getMergedEntries($repairTypes, $fromDate, $toDate, $onlyUserId)
            ->sortByDesc('sheet_date')
            ->values();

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
