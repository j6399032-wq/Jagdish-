import type { UnityFileEntry } from './scriptsVehicles.ts';

export const WORLD_FARMING_CS_SCRIPTS: UnityFileEntry[] = [
  {
    path: 'Assets/Scripts/Farming/FarmingManager.cs',
    category: 'Script',
    content: `using System.Collections.Generic;
using UnityEngine;
using BharatTractorLife.Vehicles;

namespace BharatTractorLife.Farming
{
    public enum CropType { None, Wheat, Rice, Cotton, Sugarcane }
    public enum FieldStage { Raw, Ploughed, Sown, Irrigated, Growing, HarvestReady }

    [System.Serializable]
    public class FarmFieldPlot
    {
        public string plotId;
        public string plotName;
        public Bounds worldBounds;
        public FieldStage stage = FieldStage.Raw;
        public CropType cropType = CropType.None;
        public float growthProgress = 0f; // 0..1
        public float moisture = 0f;
        public int yieldKg = 1800;
    }

    public class FarmingManager : MonoBehaviour
    {
        public List<FarmFieldPlot> farmPlots = new List<FarmFieldPlot>();
        public CropGrowthSystem cropGrowthSystem;
        public bool waterPumpActive = false;

        public void PloughField(string plotId, TractorController tractor)
        {
            var plot = farmPlots.Find(p => p.plotId == plotId);
            if (plot == null || tractor == null) return;
            if (tractor.activeAttachment != TractorAttachmentType.Plough &&
                tractor.activeAttachment != TractorAttachmentType.Rotavator) return;

            plot.stage = FieldStage.Ploughed;
            plot.cropType = CropType.None;
            plot.growthProgress = 0f;
        }

        public void SowCrop(string plotId, CropType crop, TractorController tractor)
        {
            var plot = farmPlots.Find(p => p.plotId == plotId);
            if (plot == null || plot.stage != FieldStage.Ploughed) return;
            if (tractor.activeAttachment != TractorAttachmentType.Seeder) return;

            plot.cropType = crop;
            plot.stage = FieldStage.Sown;
            plot.growthProgress = 0.05f;
        }

        public void IrrigateField(string plotId)
        {
            var plot = farmPlots.Find(p => p.plotId == plotId);
            if (plot == null) return;
            plot.moisture = 1f;
            if (plot.stage == FieldStage.Sown)
            {
                plot.stage = FieldStage.Irrigated;
            }
        }

        public int HarvestAndSell(string plotId)
        {
            var plot = farmPlots.Find(p => p.plotId == plotId);
            if (plot == null || plot.stage != FieldStage.HarvestReady) return 0;

            int pricePerKg = plot.cropType switch
            {
                CropType.Wheat => 26,
                CropType.Rice => 34,
                CropType.Cotton => 62,
                CropType.Sugarcane => 19,
                _ => 20
            };

            int payout = plot.yieldKg * pricePerKg;
            plot.stage = FieldStage.Raw;
            plot.cropType = CropType.None;
            plot.growthProgress = 0f;
            plot.moisture = 0.1f;
            return payout;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Farming/CropGrowthSystem.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Farming
{
    public class CropGrowthSystem : MonoBehaviour
    {
        public FarmingManager farmingManager;
        public float baseGrowthSpeed = 0.025f;

        private void Update()
        {
            if (farmingManager == null) return;

            foreach (var plot in farmingManager.farmPlots)
            {
                if (plot.stage == FieldStage.Irrigated || plot.stage == FieldStage.Growing)
                {
                    float moistureBonus = 0.5f + plot.moisture * 0.8f;
                    plot.growthProgress += baseGrowthSpeed * moistureBonus * Time.deltaTime;
                    plot.moisture = Mathf.Max(0.15f, plot.moisture - Time.deltaTime * 0.004f);

                    if (plot.growthProgress >= 0.35f && plot.stage == FieldStage.Irrigated)
                    {
                        plot.stage = FieldStage.Growing;
                    }

                    if (plot.growthProgress >= 1.0f)
                    {
                        plot.growthProgress = 1.0f;
                        plot.stage = FieldStage.HarvestReady;
                    }
                }
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Traffic/TrafficAI.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Traffic
{
    public class TrafficAI : MonoBehaviour
    {
        public Transform[] waypoints;
        public float cruiseSpeed = 12f;
        public float obstacleCheckDistance = 8f;
        public LayerMask trafficMask;

        private int currentIndex = 0;
        private bool stoppedForSignal = false;

        public void SetSignalState(bool redLight)
        {
            stoppedForSignal = redLight;
        }

        private void Update()
        {
            if (waypoints == null || waypoints.Length == 0) return;

            bool blocked = stoppedForSignal || Physics.Raycast(transform.position + Vector3.up * 0.7f, transform.forward, obstacleCheckDistance, trafficMask);
            if (blocked) return;

            Transform target = waypoints[currentIndex];
            Vector3 dir = target.position - transform.position;
            dir.y = 0f;

            if (dir.magnitude < 2.2f)
            {
                currentIndex = (currentIndex + 1) % waypoints.Length;
                return;
            }

            Quaternion look = Quaternion.LookRotation(dir.normalized);
            transform.rotation = Quaternion.Slerp(transform.rotation, look, Time.deltaTime * 4f);
            transform.position += transform.forward * cruiseSpeed * Time.deltaTime;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Traffic/NPCController.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Traffic
{
    public enum NPCRole { Villager, CityPedestrian, Farmer, Shopkeeper }

    public class NPCController : MonoBehaviour
    {
        public NPCRole role = NPCRole.Villager;
        public Transform[] patrolPoints;
        public float walkSpeed = 1.8f;
        public Animator animator;

        private int targetIndex = 0;

        private void Update()
        {
            if (patrolPoints == null || patrolPoints.Length == 0) return;

            Transform wp = patrolPoints[targetIndex];
            Vector3 delta = wp.position - transform.position;
            delta.y = 0f;

            if (delta.magnitude < 0.8f)
            {
                targetIndex = (targetIndex + 1) % patrolPoints.Length;
                return;
            }

            transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(delta.normalized), Time.deltaTime * 5f);
            transform.position += transform.forward * walkSpeed * Time.deltaTime;

            if (animator != null)
            {
                animator.SetFloat("Speed", walkSpeed);
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Environment/CityManager.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Environment
{
    public class CityManager : MonoBehaviour
    {
        [Header("City Infrastructure")]
        public Light[] streetLights;
        public GameObject[] trafficSignalRed;
        public GameObject[] trafficSignalGreen;
        public float signalCycleSeconds = 10f;

        private float signalTimer = 0f;
        private bool isNorthSouthGreen = true;

        public void SetNightStreetLights(bool active)
        {
            if (streetLights == null) return;
            foreach (var l in streetLights)
            {
                if (l != null) l.enabled = active;
            }
        }

        private void Update()
        {
            signalTimer += Time.deltaTime;
            if (signalTimer >= signalCycleSeconds)
            {
                signalTimer = 0f;
                isNorthSouthGreen = !isNorthSouthGreen;
                ApplySignalVisuals();
            }
        }

        private void ApplySignalVisuals()
        {
            if (trafficSignalGreen != null)
            {
                foreach (var g in trafficSignalGreen) if (g) g.SetActive(isNorthSouthGreen);
            }
            if (trafficSignalRed != null)
            {
                foreach (var r in trafficSignalRed) if (r) r.SetActive(!isNorthSouthGreen);
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Environment/MapManager.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Environment
{
    public enum WorldZone { Village, City, Highway, OffRoadMud, NatureForest, Desert }

    public class MapManager : MonoBehaviour
    {
        public Transform villageSpawn;
        public Transform citySpawn;
        public Transform highwaySpawn;
        public Transform offRoadSpawn;
        public Transform desertSpawn;

        public Transform GetSpawnPoint(WorldZone zone)
        {
            return zone switch
            {
                WorldZone.City => citySpawn,
                WorldZone.Highway => highwaySpawn,
                WorldZone.OffRoadMud => offRoadSpawn,
                WorldZone.Desert => desertSpawn,
                _ => villageSpawn
            };
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Environment/WeatherManager.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Environment
{
    public enum WeatherCondition { Clear, Rain, HeavyRain, Thunderstorm, Fog }
    public enum SeasonType { HarvestWinter, Monsoon, Summer }

    public class WeatherManager : MonoBehaviour
    {
        public WeatherCondition currentWeather = WeatherCondition.Clear;
        public SeasonType currentSeason = SeasonType.HarvestWinter;
        public ParticleSystem rainParticles;
        public Light lightningFlashLight;
        public float fogDensityClear = 0.002f;
        public float fogDensityHeavy = 0.022f;

        private float lightningTimer = 0f;

        public void SetWeather(WeatherCondition condition)
        {
            currentWeather = condition;
            if (rainParticles != null)
            {
                var emission = rainParticles.emission;
                if (condition == WeatherCondition.Rain)
                {
                    rainParticles.Play();
                    emission.rateOverTime = 240f;
                }
                else if (condition == WeatherCondition.HeavyRain || condition == WeatherCondition.Thunderstorm)
                {
                    rainParticles.Play();
                    emission.rateOverTime = 620f;
                }
                else
                {
                    rainParticles.Stop();
                }
            }

            RenderSettings.fogDensity = condition == WeatherCondition.Fog ? fogDensityHeavy : fogDensityClear;
        }

        private void Update()
        {
            if (currentWeather == WeatherCondition.Thunderstorm && lightningFlashLight != null)
            {
                lightningTimer -= Time.deltaTime;
                if (lightningTimer <= 0f)
                {
                    lightningFlashLight.intensity = 4.5f;
                    lightningTimer = Random.Range(4f, 11f);
                }
                lightningFlashLight.intensity = Mathf.Lerp(lightningFlashLight.intensity, 0f, Time.deltaTime * 8f);
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Environment/DayNightManager.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Environment
{
    public class DayNightManager : MonoBehaviour
    {
        [Range(0f, 24f)]
        public float timeOfDayHours = 10.5f;
        public float fullDayDurationSeconds = 240f;
        public Light sunLight;
        public CityManager cityManager;

        private void Update()
        {
            timeOfDayHours += (24f / Mathf.Max(30f, fullDayDurationSeconds)) * Time.deltaTime;
            if (timeOfDayHours >= 24f) timeOfDayHours -= 24f;

            float sunAngle = (timeOfDayHours / 24f) * 360f - 90f;
            if (sunLight != null)
            {
                sunLight.transform.rotation = Quaternion.Euler(sunAngle, 170f, 0f);
                bool isDay = timeOfDayHours >= 6f && timeOfDayHours <= 18.5f;
                sunLight.intensity = isDay ? 1.25f : 0.15f;
                if (cityManager != null) cityManager.SetNightStreetLights(!isDay);
            }
        }
    }
}
`,
  },
];
