<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('service_records', function (Blueprint $table) {
            if (!Schema::hasColumn('service_records', 'drain_pipe_foot')) {
                $table->decimal('drain_pipe_foot', 10, 2)->nullable()->default(0);
            }
            if (!Schema::hasColumn('service_records', 'drain_pipe_price')) {
                $table->decimal('drain_pipe_price', 10, 2)->nullable()->default(0);
            }
            if (!Schema::hasColumn('service_records', 'work_type')) {
                $table->string('work_type')->nullable();
            }
            if (!Schema::hasColumn('service_records', 'engineer_remark')) {
                $table->text('engineer_remark')->nullable();
            }
            if (!Schema::hasColumn('service_records', 'engineer_signature')) {
                $table->longText('engineer_signature')->nullable();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $columns = ['drain_pipe_foot', 'drain_pipe_price', 'work_type', 'engineer_remark', 'engineer_signature'];
        $existing = array_values(array_filter($columns, fn (string $col) => Schema::hasColumn('service_records', $col)));

        if (!empty($existing)) {
            Schema::table('service_records', function (Blueprint $table) use ($existing) {
                $table->dropColumn($existing);
            });
        }
    }
};
