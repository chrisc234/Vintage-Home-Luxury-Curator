"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const CATEGORIES = ["Clothing", "Shoes", "Jewelry", "Furniture", "Collectible", "Other"];
const PHOTO_BUCKET = "inventory-photos";
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const DEFAULT_REMINDERS = { photos: true, listings: true };

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export default function ResellerInventoryPage() {
  const supabase = useMemo(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    return url && key ? createClient(url, key) : null;
  }, []);

  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkListed, setBulkListed] = useState(null);
  const [bulkPhotosDone, setBulkPhotosDone] = useState(null);
  const [bulkSold, setBulkSold] = useState(null);
  const [reminders, setReminders] = useState(DEFAULT_REMINDERS);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [notice, setNotice] = useState("");

  const requireClient = useCallback(() => {
    if (!supabase) {
      throw new Error("Add the Supabase URL and publishable/anon key to .env.local, then restart the app.");
    }
    return supabase;
  }, [supabase]);

  const loadItems = useCallback(async () => {
    const api = requireClient();
    const { data, error } = await api
      .from("inventory_items")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;

    const itemsWithPhotos = await Promise.all((data || []).map(async (item) => {
      const folder = `${item.owner_id}/${item.id}`;
      const { data: files, error: listError } = await api.storage
        .from(PHOTO_BUCKET)
        .list(folder, { limit: 1000 });
      if (listError) throw listError;

      const paths = (files || [])
        .filter((file) => file.name && file.id)
        .map((file) => `${folder}/${file.name}`);
      const { data: signedFiles, error: signedError } = paths.length
        ? await api.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 3600)
        : { data: [], error: null };
      if (signedError) throw signedError;

      const photos = (signedFiles || []).map((file, index) => {
        if (!file.signedUrl) {
          throw new Error("Could not create a private link for an inventory photo.");
        }
        return { path: paths[index], url: file.signedUrl };
      });
      return { ...item, photos };
    }));

    setItems(itemsWithPhotos);
    setSelectedIds([]);
  }, [requireClient]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("reseller-inventory-reminders");
      if (saved) setReminders({ ...DEFAULT_REMINDERS, ...JSON.parse(saved) });
    } catch (error) {
      console.error("Could not read reminder preferences.", error);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setNotice("Add the Supabase values to .env.local to connect this app.");
      setLoading(false);
      return undefined;
    }

    let active = true;
    const refreshSession = async (currentUser) => {
      if (!active) return;
      setUser(currentUser);
      if (!currentUser) {
        setItems([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        await loadItems();
        if (active) setNotice("");
      } catch (error) {
        if (active) setNotice(`Could not load inventory: ${getErrorMessage(error)}`);
      } finally {
        if (active) setLoading(false);
      }
    };

    supabase.auth.getUser().then(({ data, error }) => {
      if (error) throw error;
      return refreshSession(data.user);
    }).catch((error) => {
      if (active) {
        setNotice(`Could not check your sign-in: ${getErrorMessage(error)}`);
        setLoading(false);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user || null;
      window.setTimeout(() => {
        void refreshSession(currentUser);
      }, 0);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [supabase, loadItems]);

  async function uploadPhotos(ownerId, itemId, files) {
    const api = requireClient();
    const uploadedPaths = [];
    try {
      for (const file of files) {
        if (!file.type.startsWith("image/")) throw new Error(`${file.name} is not an image.`);
        if (file.size > MAX_PHOTO_BYTES) throw new Error(`${file.name} is larger than 10 MB.`);

        const extension = file.name.includes(".")
          ? file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "")
          : "";
        const path = `${ownerId}/${itemId}/${crypto.randomUUID()}${extension ? `.${extension}` : ""}`;
        const { error } = await api.storage.from(PHOTO_BUCKET).upload(path, file, {
          contentType: file.type,
          cacheControl: "3600",
          upsert: false,
        });
        if (error) throw error;
        uploadedPaths.push(path);
      }
      return uploadedPaths;
    } catch (error) {
      if (uploadedPaths.length) {
        const { error: cleanupError } = await api.storage.from(PHOTO_BUCKET).remove(uploadedPaths);
        if (cleanupError) {
          console.error("Could not clean up partially uploaded photos.", cleanupError);
          throw new Error(`${getErrorMessage(error)} Photo cleanup also failed: ${getErrorMessage(cleanupError)}`);
        }
      }
      throw error;
    }
  }

  async function removePhotos(paths) {
    if (!paths.length) return;
    const { error } = await requireClient().storage.from(PHOTO_BUCKET).remove(paths);
    if (error) throw error;
  }

  function getSelectedFiles(form) {
    const values = new FormData(form);
    return [...values.getAll("photos"), ...values.getAll("cameraPhoto")]
      .filter((value) => value instanceof File && value.size > 0);
  }

  async function addItem(event) {
    event.preventDefault();
    if (!user) return;

    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get("name") || "").trim();
    const priceValue = String(values.get("price") || "");
    if (!name) return setNotice("Enter an item name.");
    if (priceValue && (!Number.isFinite(Number(priceValue)) || Number(priceValue) < 0)) {
      return setNotice("Enter a valid price of zero or more.");
    }

    setBusy(true);
    setNotice("");
    const itemId = crypto.randomUUID();
    let rowCreated = false;
    try {
      const { error } = await requireClient().from("inventory_items").insert({
        id: itemId,
        owner_id: user.id,
        name,
        category: String(values.get("category")),
        price: priceValue ? Number(priceValue) : null,
        photos_done: false,
        listed: false,
      });
      if (error) throw error;
      rowCreated = true;

      const uploaded = await uploadPhotos(user.id, itemId, getSelectedFiles(form));
      if (uploaded.length) {
        const { error: statusError } = await requireClient()
          .from("inventory_items").update({ photos_done: true }).eq("id", itemId);
        if (statusError) throw statusError;
      }

      form.reset();
      try {
        await loadItems();
      } catch (error) {
        setNotice(`Item saved, but inventory could not refresh: ${getErrorMessage(error)}`);
      }
    } catch (error) {
      setNotice(rowCreated
        ? `Item created, but its photos or status could not be saved: ${getErrorMessage(error)}`
        : `Could not save this item: ${getErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(item, field) {
    setBusy(true);
    setNotice("");
    try {
      const { error } = await requireClient()
        .from("inventory_items").update({ [field]: !item[field] }).eq("id", item.id);
      if (error) throw error;
      await loadItems();
    } catch (error) {
      setNotice(`Could not update status: ${getErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(event, item) {
    event.preventDefault();
    if (!user) return;

    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get("name") || "").trim();
    const priceValue = String(values.get("price") || "");
    if (!name) return setNotice("Enter an item name.");
    if (priceValue && (!Number.isFinite(Number(priceValue)) || Number(priceValue) < 0)) {
      return setNotice("Enter a valid price of zero or more.");
    }

    const pathsToRemove = [];
    const pathsToKeep = [];
    const replacementFiles = [];
    item.photos.forEach((photo, index) => {
      if (values.get(`removePhoto-${index}`) === "on") {
        pathsToRemove.push(photo.path);
        return;
      }
      const replacement = values.get(`replacePhoto-${index}`);
      if (replacement instanceof File && replacement.size > 0) {
        pathsToRemove.push(photo.path);
        replacementFiles.push(replacement);
      } else {
        pathsToKeep.push(photo.path);
      }
    });

    setBusy(true);
    setNotice("");
    let uploadedPaths = [];
    try {
      uploadedPaths = await uploadPhotos(
        user.id,
        item.id,
        [...replacementFiles, ...getSelectedFiles(form)],
      );
      const { error } = await requireClient().from("inventory_items").update({
        name,
        category: String(values.get("category")),
        price: priceValue ? Number(priceValue) : null,
        photos_done: pathsToKeep.length + uploadedPaths.length > 0,
      }).eq("id", item.id);

      if (error) {
        if (uploadedPaths.length) await removePhotos(uploadedPaths);
        throw error;
      }

      setEditingId(null);
      let cleanupNotice = "";
      try {
        await removePhotos(pathsToRemove);
      } catch (error) {
        cleanupNotice = `Changes saved, but an old photo could not be removed: ${getErrorMessage(error)}`;
      }
      try {
        await loadItems();
        if (cleanupNotice) setNotice(cleanupNotice);
      } catch (error) {
        setNotice(`Changes saved, but inventory could not refresh: ${getErrorMessage(error)}`);
      }
    } catch (error) {
      setNotice(`Could not save item changes: ${getErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  }

  async function deleteItems(ids) {
    const selectedItems = items.filter((item) => ids.includes(item.id));
    if (!selectedItems.length) return;
    if (!window.confirm(`Delete ${selectedItems.length} selected item(s)? This cannot be undone.`)) return;

    setBusy(true);
    setNotice("");
    try {
      await removePhotos(selectedItems.flatMap((item) => item.photos.map((photo) => photo.path)));
      const { error } = await requireClient().from("inventory_items").delete().in("id", ids);
      if (error) throw error;
      setEditingId(null);
      await loadItems();
    } catch (error) {
      setNotice(`Could not delete the selected item(s): ${getErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  }

  async function applyBulkStatus() {
    if (!selectedIds.length || (bulkListed === null && bulkPhotosDone === null && bulkSold === null)) return;

    setBusy(true);
    setNotice("");
    try {
      const updates = {};
      if (bulkListed !== null) updates.listed = bulkListed;
      if (bulkPhotosDone !== null) updates.photos_done = bulkPhotosDone;
      if (bulkSold !== null) updates.sold = bulkSold;
      const { error } = await requireClient()
        .from("inventory_items").update(updates).in("id", selectedIds);
      if (error) throw error;
      setBulkListed(null);
      setBulkPhotosDone(null);
      setBulkSold(null);
      await loadItems();
    } catch (error) {
      setNotice(`Could not update selected items: ${getErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  }

  async function signIn(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get("email") || "").trim();
    setBusy(true);
    setNotice("");
    try {
      const { error } = await requireClient().auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/` },
      });
      if (error) throw error;
      setNotice("Check your email for the secure sign-in link.");
      form.reset();
    } catch (error) {
      setNotice(`Could not send the sign-in link: ${getErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      const { error } = await requireClient().auth.signOut();
      if (error) throw error;
    } catch (error) {
      setNotice(`Could not sign out: ${getErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  }

  function changeReminder(field, value) {
    const updated = { ...reminders, [field]: value };
    setReminders(updated);
    try {
      localStorage.setItem("reseller-inventory-reminders", JSON.stringify(updated));
    } catch (error) {
      setNotice(`Could not save reminder preferences: ${getErrorMessage(error)}`);
    }
  }

  function toggleSelected(id) {
    setSelectedIds((current) => current.includes(id)
      ? current.filter((selectedId) => selectedId !== id)
      : [...current, id]);
  }

  const activeItems = items.filter((item) => !item.sold);
  const soldItems = items.filter((item) => item.sold);
  const itemsNeedingPhotos = activeItems.filter((item) => !item.photos_done);
  const itemsNeedingListings = activeItems.filter((item) => !item.listed);

  return (
    <main className="shell">
      <header className="top">
        {user && (
          <div className="account">
            <span>{user.email}</span>
            <button type="button" className="secondary" onClick={signOut} disabled={busy}>Sign out</button>
          </div>
        )}
        <p className="eyebrow">INVENTORY ORGANIZER</p>
        <h1>Keep each item together.</h1>
        <p className="subhead">Track photos and listings in one place.</p>
      </header>

      {!user ? (
        <section className="panel sign-in">
          <h2>Sign in</h2>
          <p>Enter your email and we’ll send you a secure sign-in link.</p>
          <form onSubmit={signIn}>
            <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
            <button type="submit" disabled={busy || loading || !supabase}>Email me a sign-in link</button>
          </form>
          {loading && <p className="notice">Checking sign-in…</p>}
          {notice && <p className="message" role="status">{notice}</p>}
        </section>
      ) : (
        <>
          <section className="reminders" aria-labelledby="reminders-title">
            <div>
              <h2 id="reminders-title">Needs your attention</h2>
              <div className="reminder-lists">
                {reminders.listings ? (
                  <details>
                    <summary>Listings needed ({itemsNeedingListings.length})</summary>
                    {itemsNeedingListings.length
                      ? <ul>{itemsNeedingListings.map((item) => <li key={item.id}>{item.name} <span>{item.category}</span></li>)}</ul>
                      : <p className="empty">No items need listing.</p>}
                  </details>
                ) : <p className="notice">Listing reminders are off.</p>}
                {reminders.photos ? (
                  <details>
                    <summary>Photos needed ({itemsNeedingPhotos.length})</summary>
                    {itemsNeedingPhotos.length
                      ? <ul>{itemsNeedingPhotos.map((item) => <li key={item.id}>{item.name} <span>{item.category}</span></li>)}</ul>
                      : <p className="empty">No items need photos.</p>}
                  </details>
                ) : <p className="notice">Photo reminders are off.</p>}
              </div>
            </div>
            <div className="switches">
              <label><input type="checkbox" checked={reminders.photos} onChange={(event) => changeReminder("photos", event.target.checked)} /> Photo prompts</label>
              <label><input type="checkbox" checked={reminders.listings} onChange={(event) => changeReminder("listings", event.target.checked)} /> Listing prompts</label>
            </div>
          </section>

          <section className="panel" aria-labelledby="add-title">
            <h2 id="add-title">Add an item</h2>
            <form onSubmit={addItem}>
              <label>Item name<input name="name" required maxLength={100} placeholder="e.g. Vintage denim jacket" /></label>
              <label>Price <span className="currency-input"><span aria-hidden="true">$</span><input name="price" type="number" min="0" step="0.01" inputMode="decimal" aria-label="Price in dollars" /></span></label>
              <label>Type<select name="category" defaultValue="Clothing">{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
              <label>Choose existing photos<input name="photos" type="file" accept="image/*" multiple /></label>
              <label>Take a photo with camera<input name="cameraPhoto" type="file" accept="image/*" capture="environment" /></label>
              <button type="submit" disabled={busy}>Save item</button>
            </form>
            <p className="notice">Your inventory and photos are stored in your private Supabase account. Photos up to 10 MB each.</p>
          </section>

          <section className="items" aria-labelledby="items-title">
            <div className="items-heading">
              <h2 id="items-title">Your items <span>{items.length}</span></h2>
              <div className="bulk-actions">
                <fieldset className="bulk-status-options">
                  <legend>Update selected items</legend>
                  <label><input type="checkbox" checked={bulkListed === true} onChange={(event) => setBulkListed(event.target.checked ? true : null)} /> Listings done</label>
                  <label><input type="checkbox" checked={bulkListed === false} onChange={(event) => setBulkListed(event.target.checked ? false : null)} /> Not listed</label>
                  <label><input type="checkbox" checked={bulkPhotosDone === true} onChange={(event) => setBulkPhotosDone(event.target.checked ? true : null)} /> Photos done</label>
                  <label><input type="checkbox" checked={bulkPhotosDone === false} onChange={(event) => setBulkPhotosDone(event.target.checked ? false : null)} /> Photos needed</label>
                  <label><input type="checkbox" checked={bulkSold === true} onChange={(event) => setBulkSold(event.target.checked ? true : null)} /> Mark as sold</label>
                  <button type="button" onClick={applyBulkStatus} disabled={busy || !selectedIds.length || (bulkListed === null && bulkPhotosDone === null && bulkSold === null)}>Apply updates ({selectedIds.length})</button>
                </fieldset>
                <button type="button" className="delete-button" onClick={() => void deleteItems(selectedIds)} disabled={busy || !selectedIds.length}>Delete selected ({selectedIds.length})</button>
              </div>
            </div>

            {loading ? <p className="notice">Loading inventory…</p>
              : items.length === 0 ? <p className="empty">No items yet. Add your first item above.</p>
                : CATEGORIES.map((category) => {
                  const categoryItems = activeItems.filter((item) => item.category === category);
                  if (!categoryItems.length) return null;
                  return (
                    <section className="category-group" key={category}>
                      <h3>{category} <span>{categoryItems.length}</span></h3>
                      {categoryItems.map((item) => (
                        <article className="item" key={item.id}>
                          <label className="select-item">
                            <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleSelected(item.id)} /> Select
                          </label>
                          <div className="photos">
                            {item.photos.length
                              ? item.photos.map((photo) => <img key={photo.path} src={photo.url} alt={`${item.name} photo`} />)
                              : <span className="no-photo">No photos added</span>}
                          </div>
                          <div className="item-info">
                            <p className="eyebrow">{item.category}</p>
                            <h3>{item.name}</h3>
                            <p>Price: <strong>{item.price === null ? "Not set" : `$${Number(item.price).toFixed(2)}`}</strong></p>
                            <p>Photos: <strong>{item.photos_done ? "Done" : "Needed"}</strong> · Listing: <strong>{item.listed ? "Listed" : "Not listed"}</strong></p>
                            <div className="actions">
                              <button type="button" onClick={() => void changeStatus(item, "photos_done")} disabled={busy}>{item.photos_done ? "Mark photos needed" : "Mark photos done"}</button>
                              <button type="button" onClick={() => void changeStatus(item, "listed")} disabled={busy}>{item.listed ? "Mark not listed" : "Mark listed"}</button>
                              <button type="button" className="secondary" onClick={() => setEditingId(editingId === item.id ? null : item.id)}>Edit item</button>
                              <button type="button" className="secondary" onClick={() => void changeStatus(item, "sold")} disabled={busy}>Mark as sold</button>
                              <button type="button" className="delete-button" onClick={() => void deleteItems([item.id])} disabled={busy}>Delete item</button>
                            </div>

                            {editingId === item.id && (
                              <form className="edit-form" onSubmit={(event) => void saveEdit(event, item)}>
                                <label>Item name<input name="name" required maxLength={100} defaultValue={item.name} /></label>
                                <label>Price <span className="currency-input"><span aria-hidden="true">$</span><input name="price" type="number" min="0" step="0.01" inputMode="decimal" aria-label="Price in dollars" defaultValue={item.price ?? ""} /></span></label>
                                <label>Type<select name="category" defaultValue={item.category}>{CATEGORIES.map((option) => <option key={option}>{option}</option>)}</select></label>
                                {item.photos.length > 0 ? (
                                  <fieldset className="photo-editor">
                                    <legend>Current photos</legend>
                                    {item.photos.map((photo, index) => (
                                      <div className="editable-photo" key={photo.path}>
                                        <img src={photo.url} alt={`${item.name} photo ${index + 1}`} />
                                        <label><input type="checkbox" name={`removePhoto-${index}`} /> Remove this photo</label>
                                        <label>Replace with<input type="file" name={`replacePhoto-${index}`} accept="image/*" /></label>
                                      </div>
                                    ))}
                                  </fieldset>
                                ) : <p className="notice">No current photos to remove or replace.</p>}
                                <label>Add photos to this item<input name="photos" type="file" accept="image/*" multiple /></label>
                                <label>Take another photo<input name="cameraPhoto" type="file" accept="image/*" capture="environment" /></label>
                                <div className="actions">
                                  <button type="submit" disabled={busy}>Save changes</button>
                                  <button type="button" className="secondary" onClick={() => setEditingId(null)}>Cancel</button>
                                </div>
                              </form>
                            )}
                          </div>
                        </article>
                      ))}
                    </section>
                  );
                })}

            {soldItems.length > 0 && (
              <section className="category-group" aria-labelledby="sold-items-title">
                <h3 id="sold-items-title">Sold <span>{soldItems.length}</span></h3>
                {soldItems.map((item) => (
                  <article className="item" key={item.id}>
                    <label className="select-item">
                      <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleSelected(item.id)} /> Select
                    </label>
                    <div className="photos">
                      {item.photos.length
                        ? item.photos.map((photo) => <img key={photo.path} src={photo.url} alt={`${item.name} photo`} />)
                        : <span className="no-photo">No photos added</span>}
                    </div>
                    <div className="item-info">
                      <p className="eyebrow">{item.category} · Sold</p>
                      <h3>{item.name}</h3>
                      <p>Price: <strong>{item.price === null ? "Not set" : `$${Number(item.price).toFixed(2)}`}</strong></p>
                      <div className="actions">
                        <button type="button" className="secondary" onClick={() => void changeStatus(item, "sold")} disabled={busy}>Mark as not sold</button>
                        <button type="button" className="delete-button" onClick={() => void deleteItems([item.id])} disabled={busy}>Delete item</button>
                      </div>
                    </div>
                  </article>
                ))}
              </section>
            )}
          </section>
          {notice && <p className="message" role="status">{notice}</p>}
          <footer>Your signed-in account keeps inventory and photos private.</footer>
        </>
      )}
    </main>
  );
}
