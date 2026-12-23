"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useRouter, useParams } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import dynamic from "next/dynamic";
const RichEditor = dynamic(() => import("@/components/RichEditor"), {
  ssr: false,
  loading: () => (
    <div className="h-[200px] w-full bg-gray-100 animate-pulse rounded-lg flex items-center justify-center text-gray-400">
      Loading Editor...
    </div>
  ),
});
import { useEffect, useState } from "react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ImageField } from "@/components/media";
import { Trash2, PlusCircle } from "lucide-react";
import cityApi from "@/lib/api/city/city.api";
import areaApi, {
  CreateAreaData,
  SizeContentItem,
} from "@/lib/api/area/area.api";
import { propertyApi } from "@/lib/api";
import { toTitleCase } from "@/lib/utils";
import { MARLA_STANDARDS } from "@/lib/area-units";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const SIZE_OPTIONS = [
  { value: "2marla", label: "2 Marla" },
  { value: "3marla", label: "3 Marla" },
  { value: "5marla", label: "5 Marla" },
  { value: "10marla", label: "10 Marla" },
  { value: "1kanal", label: "1 Kanal" },
];

interface AreaItem {
  _id?: string;
  name: string;
  areaSlug?: string;
  sizeContents: SizeContentItem[];
}

const formSchema = z.object({
  name: z
    .string()
    .min(2, { message: "City name must be at least 2 characters" }),
  state: z.string().min(2, { message: "State/Province is required" }),
  country: z.string().min(2, { message: "Country is required" }),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  canonicalUrl: z.string().optional(),
  description: z.string().optional(),
  rentMetaTitle: z.string().optional(),
  rentMetaDescription: z.string().optional(),
  rentContent: z.string().optional(),
  rentFaq: z.string().optional(),
  thumbnail: z.string().optional(),
  marlaSqft: z.string().optional(),
  typeContents: z
    .array(
      z.object({
        propertyType: z.string().min(1, "Type is required"),
        purpose: z.enum(["rent", "all"]),
        metaTitle: z.string().optional(),
        metaDescription: z.string().optional(),
        content: z.string().optional(),
      }),
    )
    .optional(),
  sizeContents: z
    .array(
      z.object({
        size: z.enum(["2marla", "3marla", "5marla", "10marla", "1kanal"]),
        purpose: z.enum(["rent", "all"]),
        metaTitle: z.string().optional(),
        metaDescription: z.string().optional(),
        content: z.string().optional(),
      }),
    )
    .optional(),
});

export default function EditCityPage() {
  const router = useRouter();
  const params = useParams();
  const cityId = params.id as string;
  const [loading, setLoading] = useState(true);
  const [availableTypes, setAvailableTypes] = useState<string[]>([]);

  // 🆕 Area-related state
  const [cityAreas, setCityAreas] = useState<AreaItem[]>([]);
  const [selectedAreaId, setSelectedAreaId] = useState<string>(""); // "" = new area
  const [areaName, setAreaName] = useState("");
  const [areaSizeContents, setAreaSizeContents] = useState<SizeContentItem[]>(
    [],
  );
  const [savingArea, setSavingArea] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      state: "",
      country: "Pakistan",
      metaTitle: "",
      metaDescription: "",
      canonicalUrl: "",
      description: "",
      rentMetaTitle: "",
      rentMetaDescription: "",
      rentContent: "",
      rentFaq: "",
      thumbnail: "",
      marlaSqft: "225",
      typeContents: [],
      sizeContents: [],
    },
  });

  /*
   * Subscribed with useWatch instead of form.watch(): watch() returns a new
   * function on every render, which makes React Compiler skip memoising the
   * whole page. Same value, no bail-out.
   */
  const cityName = useWatch({ control: form.control, name: "name" });

  const isLoading = form.formState.isSubmitting || loading;

  useEffect(() => {
    const fetchCity = async () => {
      try {
        setLoading(true);
        const city = await cityApi.getById(cityId);
        form.reset({
          name: city.name || "",
          state: city.state || "",
          country: city.country || "Pakistan",
          metaTitle: city.metaTitle || "",
          metaDescription: city.metaDescription || "",
          canonicalUrl: city.canonicalUrl || "",
          description: city.description || "",
          rentMetaTitle: city.rentMetaTitle || "",
          rentMetaDescription: city.rentMetaDescription || "",
          rentContent: city.rentContent || "",
          rentFaq: city.rentFaq || "",
          thumbnail: city.thumbnail || "",
          marlaSqft: String(city.marlaSqft || 225),
          typeContents: city.typeContents || [],
          sizeContents: city.sizeContents || [],
        });
      } catch (error: any) {
        toast.error("Error", {
          description: error?.response?.data?.message || "Failed to load city.",
        });
        router.push("/dashboard/city");
      } finally {
        setLoading(false);
      }
    };
    const fetchTypes = async () => {
      try {
        const types = await propertyApi.getTypes();
        setAvailableTypes(types || []);
      } catch (e) {
        console.error(e);
      }
    };
    const fetchAreas = async () => {
      try {
        const areas = await areaApi.getAll(cityId);
        setCityAreas(areas || []);
      } catch (e) {
        console.error(e);
      }
    };
    if (cityId) {
      fetchCity();
      fetchTypes();
      fetchAreas();
    }
  }, [cityId, form, router]);

  const addTypeContent = () => {
    const cur = form.getValues("typeContents") || [];
    form.setValue("typeContents", [
      ...cur,
      {
        propertyType: "",
        purpose: "rent",
        metaTitle: "",
        metaDescription: "",
        content: "",
      },
    ]);
  };
  const removeTypeContent = (i: number) =>
    form.setValue(
      "typeContents",
      (form.getValues("typeContents") || []).filter((_, idx) => idx !== i),
    );

  const addSizeContent = () => {
    const cur = form.getValues("sizeContents") || [];
    form.setValue("sizeContents", [
      ...cur,
      {
        size: "5marla",
        purpose: "all",
        metaTitle: "",
        metaDescription: "",
        content: "",
      },
    ]);
  };
  const removeSizeContent = (i: number) =>
    form.setValue(
      "sizeContents",
      (form.getValues("sizeContents") || []).filter((_, idx) => idx !== i),
    );

  // 🆕 Area handlers — "new" sentinel used because Radix Select disallows empty string values
  const handleSelectArea = (id: string) => {
    if (id === "new") {
      setSelectedAreaId("");
      setAreaName("");
      setAreaSizeContents([]);
      return;
    }
    setSelectedAreaId(id);
    const found = cityAreas.find((a) => a._id === id);
    setAreaName(found?.name || "");
    setAreaSizeContents(found?.sizeContents || []);
  };

  const addAreaSizeContent = () => {
    setAreaSizeContents((prev) => [
      ...prev,
      {
        size: "5marla",
        purpose: "all",
        metaTitle: "",
        metaDescription: "",
        content: "",
      },
    ]);
  };

  const removeAreaSizeContent = (idx: number) => {
    setAreaSizeContents((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateAreaSizeContentField = (
    idx: number,
    field: keyof SizeContentItem,
    value: string,
  ) => {
    setAreaSizeContents((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)),
    );
  };

  const generateSlug = (name: string) =>
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const saveArea = async () => {
    if (!areaName.trim()) {
      toast.error("Error", { description: "Area name is required." });
      return;
    }
    setSavingArea(true);
    try {
      const payload: Partial<CreateAreaData> = {
        name: toTitleCase(areaName.trim()),
        city: cityId,
        areaSlug: generateSlug(areaName),
        sizeContents: areaSizeContents,
      };

      if (selectedAreaId) {
        await areaApi.update(selectedAreaId, payload);
        toast.success("Area updated successfully!");
      } else {
        const created = await areaApi.create(payload as CreateAreaData);
        toast.success("Area created successfully!");
        setSelectedAreaId(created._id);
      }

      const refreshed = await areaApi.getAll(cityId);
      setCityAreas(refreshed || []);
    } catch (error: any) {
      toast.error("Error", {
        description: error?.response?.data?.message || "Failed to save area.",
      });
    } finally {
      setSavingArea(false);
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      const payload = {
        ...values,
        name: toTitleCase(values.name.trim()),
        state: toTitleCase(values.state.trim()),
        country: toTitleCase(values.country.trim()),
        marlaSqft: Number(values.marlaSqft) || 225,
      };
      await cityApi.update(cityId, payload);
      toast.success("City updated successfully!");
      router.push("/dashboard/city");
    } catch (error: any) {
      toast.error("Error", {
        description:
          error?.response?.data?.message ||
          error?.message ||
          "Failed to update city.",
      });
    }
  }

  if (loading) {
    return (
      <div className="w-full flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-3 text-gray-600">Loading city...</span>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="max-w-5xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg px-3 py-4 sm:p-6 lg:p-8">
          <h1 className="text-2xl font-semibold text-gray-800 mb-2">
            Edit City
          </h1>
          <p className="text-gray-600 mb-8">Update city information.</p>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>City Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Karachi" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="state"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>State / Province *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Sindh" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="country"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Country *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Pakistan" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="thumbnail"
                render={({ field }) => (
                  <FormItem>
                    <ImageField
                      label="City Thumbnail (Optional)"
                      value={field.value}
                      onChange={field.onChange}
                      folder="cities"
                      context={cityName || "City"}
                      aspect="wide"
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="metaTitle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Meta Title (SEO)</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="SEO Title"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="canonicalUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Canonical URL</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://example.com/city"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="metaDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Meta Description (SEO)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="SEO Description"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      City Description (Rich Text - General)
                    </FormLabel>
                    <FormControl>
                      <RichEditor
                        value={field.value || ""}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* ── Specific Content Sections ─────────────────────────── */}
              <div className="grid grid-cols-1 gap-6 p-4 bg-gray-50 rounded-lg border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-700">
                  Specific Content Sections
                </h3>
                <p className="text-sm text-gray-500 -mt-4">
                  SEO and text for this city's guest houses page (/guest-houses/city-name). If
                  left empty, the general description above will be used.
                </p>

                {/* Guest houses page */}
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="rentMetaTitle"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-primary font-medium">
                            Guest houses page — Meta Title (SEO)
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g. Guest Houses in {city} from {price}/Night | GuestHouse.com.pk"
                              {...field}
                              value={field.value || ""}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="rentMetaDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-primary font-medium">
                            Guest houses page — Meta Description (SEO)
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g. Compare {count} guest houses in {city}… ({count}, {price}, {city} are filled in)"
                              {...field}
                              value={field.value || ""}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="rentContent"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-primary font-medium">
                          Guest houses page — Content (Rich Text)
                        </FormLabel>
                        <FormControl>
                          <RichEditor
                            value={field.value || ""}
                            onChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="rentFaq"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-primary font-medium">
                          Guest houses page — Questions and answers
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            rows={12}
                            placeholder={"Q: Which area is closest to the airport?\nA: Your answer.\n\nQ: Next question?\nA: Its answer."}
                            {...field}
                            value={field.value || ""}
                          />
                        </FormControl>
                        <p className="text-xs text-muted-foreground">
                          One question per block: a line starting with Q:, then a line starting with A:, then an empty line. The price question is added by itself.
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

              </div>
              {/* end Specific Content Sections */}

              <div className="flex gap-4 pt-6">
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 bg-gray-800 hover:bg-gray-900"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    "Update City"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
}
