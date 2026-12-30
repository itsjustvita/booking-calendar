<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserCategoryRequest;
use App\Http\Requests\Admin\UpdateUserCategoryRequest;
use App\Models\UserCategory;
use Inertia\Inertia;
use Inertia\Response;

class UserCategoryController extends Controller
{
    public function __construct()
    {
        $this->middleware('admin');
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreUserCategoryRequest $request)
    {
        UserCategory::create([
            ...$request->validated(),
            'created_by' => auth()->id(),
        ]);

        return redirect()->route('admin.settings.index')
            ->with('success', 'Kategorie erfolgreich erstellt.');
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(UserCategory $category): Response
    {
        return Inertia::render('admin/categories/edit', [
            'category' => $category,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateUserCategoryRequest $request, UserCategory $category)
    {
        $category->update($request->validated());

        return redirect()->route('admin.settings.index')
            ->with('success', 'Kategorie erfolgreich aktualisiert.');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(UserCategory $category)
    {
        // Prüfe, ob Kategorie noch Benutzer hat
        if ($category->users()->count() > 0) {
            return redirect()->route('admin.settings.index')
                ->with('error', 'Kategorie kann nicht gelöscht werden, da sie noch Benutzern zugewiesen ist.');
        }

        $category->delete();

        return redirect()->route('admin.settings.index')
            ->with('success', 'Kategorie erfolgreich gelöscht.');
    }
}
