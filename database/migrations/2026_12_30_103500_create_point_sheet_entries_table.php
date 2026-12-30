<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('point_sheet_entries')) {
            Schema::create('point_sheet_entries', function (Blueprint $table) {
                $table->id();
                $table->date('sheet_date');
                $table->unsignedBigInteger('master_id');
                $table->unsignedBigInteger('user_id');
                $table->integer('points')->nullable();
                $table->boolean('is_absent')->default(false);
                $table->unsignedBigInteger('created_by')->nullable();
                $table->timestamps();

                $table->unique(['sheet_date', 'master_id', 'user_id'], 'point_sheet_unique');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('point_sheet_entries');
    }
};
