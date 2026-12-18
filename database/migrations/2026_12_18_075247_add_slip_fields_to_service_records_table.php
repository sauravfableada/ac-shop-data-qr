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
            $table->decimal('drain_pipe_foot', 10, 2)->nullable()->default(0);
            $table->decimal('drain_pipe_price', 10, 2)->nullable()->default(0);
            $table->string('work_type')->nullable();
            $table->text('engineer_remark')->nullable();
            $table->longText('engineer_signature')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('service_records', function (Blueprint $table) {
            $table->dropColumn(['drain_pipe_foot', 'drain_pipe_price', 'work_type', 'engineer_remark', 'engineer_signature']);
        });
    }
};
