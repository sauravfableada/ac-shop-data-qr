<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ac_units', function (Blueprint $table) {
            if (!Schema::hasColumn('ac_units', 'is_qr_printed')) {
                $table->boolean('is_qr_printed')->default(false)->after('status');
            }
        });
    }

    public function down(): void
    {
        Schema::table('ac_units', function (Blueprint $table) {
            if (Schema::hasColumn('ac_units', 'is_qr_printed')) {
                $table->dropColumn('is_qr_printed');
            }
        });
    }
};
