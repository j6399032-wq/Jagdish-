import type { UnityFileEntry } from './scriptsVehicles.ts';

export const SYSTEM_CS_SCRIPTS: UnityFileEntry[] = [
  {
    path: 'Assets/Scripts/Economy/GarageManager.cs',
    category: 'Script',
    content: `using UnityEngine;
using BharatTractorLife.Vehicles;

namespace BharatTractorLife.Economy
{
    public class GarageManager : MonoBehaviour
    {
        public EconomyManager economy;
        public VehicleController selectedVehicle;

        public void ApplyPaintColor(Color newColor)
        {
            if (selectedVehicle == null) return;
            selectedVehicle.paintColor = newColor;
            foreach (var r in selectedVehicle.GetComponentsInChildren<Renderer>())
            {
                if (r.gameObject.CompareTag("BodyPaint"))
                {
                    r.material.color = newColor;
                }
            }
        }

        public void SetNumberPlate(string plate)
        {
            if (selectedVehicle != null) selectedVehicle.numberPlate = plate.ToUpperInvariant();
        }

        public bool UpgradeEngine(int cost)
        {
            if (selectedVehicle == null || !economy.SpendMoney(cost)) return false;
            selectedVehicle.maxMotorTorque *= 1.15f;
            selectedVehicle.topSpeedKmh += 6f;
            return true;
        }

        public bool RepairAndRefuel(int cost)
        {
            if (selectedVehicle == null || !economy.SpendMoney(cost)) return false;
            if (selectedVehicle.damageSystem != null) selectedVehicle.damageSystem.RepairFull();
            if (selectedVehicle.fuelManager != null) selectedVehicle.fuelManager.currentFuelLiters = selectedVehicle.fuelManager.maxFuelLiters;
            return true;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Economy/VehicleShopManager.cs',
    category: 'Script',
    content: `using System.Collections.Generic;
using UnityEngine;

namespace BharatTractorLife.Economy
{
    [System.Serializable]
    public class VehicleCatalogItem
    {
        public string vehicleId;
        public string title;
        public int priceINR;
        public bool unlocked;
    }

    public class VehicleShopManager : MonoBehaviour
    {
        public List<VehicleCatalogItem> catalog = new List<VehicleCatalogItem>();
        public EconomyManager economy;

        public bool PurchaseVehicle(string vehicleId)
        {
            var item = catalog.Find(v => v.vehicleId == vehicleId);
            if (item == null || item.unlocked) return false;
            if (!economy.SpendMoney(item.priceINR)) return false;
            item.unlocked = true;
            return true;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Missions/MissionManager.cs',
    category: 'Script',
    content: `using System.Collections.Generic;
using UnityEngine;
using BharatTractorLife.Economy;

namespace BharatTractorLife.Missions
{
    public enum GameModeType
    {
        FreeDrive,
        Farming,
        VillageLife,
        CityDriving,
        Transport,
        OffRoad,
        Challenge,
        Multiplayer
    }

    [System.Serializable]
    public class MissionData
    {
        public string missionId;
        public string title;
        public string description;
        public GameModeType mode;
        public Vector3 targetPosition;
        public int rewardINR;
        public bool completed;
    }

    public class MissionManager : MonoBehaviour
    {
        public List<MissionData> missions = new List<MissionData>();
        public MissionData activeMission;
        public EconomyManager economy;

        public void StartMission(string missionId)
        {
            activeMission = missions.Find(m => m.missionId == missionId);
        }

        public void CompleteActiveMission()
        {
            if (activeMission == null || activeMission.completed) return;
            activeMission.completed = true;
            if (economy != null) economy.AddMoney(activeMission.rewardINR);
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Economy/EconomyManager.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Economy
{
    public class EconomyManager : MonoBehaviour
    {
        public int walletINR = 250000;
        public int dailyRewardStreak = 1;

        public void AddMoney(int amount)
        {
            if (amount <= 0) return;
            walletINR += amount;
        }

        public bool SpendMoney(int amount)
        {
            if (amount <= 0 || walletINR < amount) return false;
            walletINR -= amount;
            return true;
        }

        public int ClaimDailyReward()
        {
            int reward = 5000 + dailyRewardStreak * 2500;
            walletINR += reward;
            dailyRewardStreak++;
            return reward;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/SaveSystem/SaveManager.cs',
    category: 'Script',
    content: `using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace BharatTractorLife.SaveSystem
{
    [System.Serializable]
    public class PlayerSaveData
    {
        public int walletINR = 250000;
        public string activeVehicleId = "tractor_green";
        public List<string> ownedVehicleIds = new List<string> { "tractor_green", "hatchback_car", "motorcycle" };
        public int dailyStreak = 1;
    }

    public class SaveManager : MonoBehaviour
    {
        private string SavePath => Path.Combine(Application.persistentDataPath, "bharat_tractor_save.json");

        public void SaveGame(PlayerSaveData data)
        {
            string json = JsonUtility.ToJson(data, true);
            File.WriteAllText(SavePath, json);
        }

        public PlayerSaveData LoadGame()
        {
            if (!File.Exists(SavePath)) return new PlayerSaveData();
            string json = File.ReadAllText(SavePath);
            return JsonUtility.FromJson<PlayerSaveData>(json) ?? new PlayerSaveData();
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/UI/MobileUIManager.cs',
    category: 'Script',
    content: `using UnityEngine;
using UnityEngine.UI;
using BharatTractorLife.Vehicles;

namespace BharatTractorLife.UI
{
    public class MobileUIManager : MonoBehaviour
    {
        public VehicleController activeVehicle;
        public VehicleCamera vehicleCamera;
        public VehicleEnterExit enterExit;

        [Header("HUD Readouts")]
        public Text speedText;
        public Text gearText;
        public Image fuelFillBar;
        public Image healthFillBar;

        [Header("Touch Controls")]
        public bool useSteeringWheel = true;
        private float touchThrottle;
        private float touchSteer;
        private bool touchHandbrake;

        public void OnAccelerateDown() => touchThrottle = 1f;
        public void OnAccelerateUp() => touchThrottle = 0f;
        public void OnBrakeDown() => touchThrottle = -1f;
        public void OnBrakeUp() => touchThrottle = 0f;
        public void OnSteerLeftDown() => touchSteer = -1f;
        public void OnSteerRightDown() => touchSteer = 1f;
        public void OnSteerUp() => touchSteer = 0f;
        public void OnSteeringWheelChanged(float normalizedAngle) => touchSteer = Mathf.Clamp(normalizedAngle, -1f, 1f);
        public void OnHandbrakeToggle(bool active) => touchHandbrake = active;
        public void OnGearUp() { if (activeVehicle) activeVehicle.ShiftGear(activeVehicle.currentGear + 1); }
        public void OnGearDown() { if (activeVehicle) activeVehicle.ShiftGear(activeVehicle.currentGear - 1); }
        public void OnCameraSwitch() { if (vehicleCamera) vehicleCamera.SwitchCameraMode(); }
        public void OnEnterExitPressed() { if (enterExit) enterExit.TryToggleEnterExit(); }

        private void Update()
        {
            if (!activeVehicle) return;

            float kbThrottle = Input.GetAxis("Vertical");
            float kbSteer = Input.GetAxis("Horizontal");
            float finalThrottle = Mathf.Abs(touchThrottle) > 0.05f ? touchThrottle : kbThrottle;
            float finalSteer = Mathf.Abs(touchSteer) > 0.05f ? touchSteer : kbSteer;
            activeVehicle.SetInputs(finalThrottle, finalSteer, touchHandbrake || Input.GetKey(KeyCode.Space));

            if (speedText) speedText.text = $"{Mathf.RoundToInt(activeVehicle.currentSpeedKmh)} KM/H";
            if (gearText) gearText.text = activeVehicle.currentGear == -1 ? "R" : activeVehicle.currentGear == 0 ? "N" : activeVehicle.currentGear.ToString();
            if (fuelFillBar && activeVehicle.fuelManager) fuelFillBar.fillAmount = activeVehicle.fuelManager.NormalizedFuel;
            if (healthFillBar && activeVehicle.damageSystem) healthFillBar.fillAmount = activeVehicle.damageSystem.currentHealth / activeVehicle.damageSystem.maxHealth;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Core/GameManager.cs',
    category: 'Script',
    content: `using UnityEngine;
using UnityEngine.SceneManagement;
using BharatTractorLife.Missions;

namespace BharatTractorLife.Core
{
    public enum GraphicsPreset { Low, Medium, High, Ultra }

    public class GameManager : MonoBehaviour
    {
        public static GameManager Instance { get; private set; }
        public GameModeType currentMode = GameModeType.FreeDrive;
        public GraphicsPreset graphicsQuality = GraphicsPreset.Ultra;
        public int targetFPS = 120;
        public bool isPaused = false;

        private void Awake()
        {
            if (Instance != null && Instance != this) { Destroy(gameObject); return; }
            Instance = this;
            DontDestroyOnLoad(gameObject);
            Screen.orientation = ScreenOrientation.LandscapeLeft;
            ApplyGraphicsSettings(graphicsQuality, targetFPS);
        }

        public void ApplyGraphicsSettings(GraphicsPreset preset, int fps)
        {
            graphicsQuality = preset;
            targetFPS = fps == 30 ? 30 : fps == 60 ? 60 : 120;
            QualitySettings.SetQualityLevel((int)preset, true);
            Application.targetFrameRate = targetFPS;
        }

        public void StartGameMode(GameModeType mode)
        {
            currentMode = mode;
            SceneManager.LoadScene("BharatOpenWorld");
        }

        public void TogglePause()
        {
            isPaused = !isPaused;
            Time.timeScale = isPaused ? 0f : 1f;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Multiplayer/MultiplayerManager.cs',
    category: 'Script',
    content: `using System;
using System.Collections.Generic;
using System.Net.WebSockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using UnityEngine;

namespace BharatTractorLife.Multiplayer
{
    [Serializable]
    public class RemotePlayerState
    {
        public string playerId;
        public string playerName;
        public string vehicleId;
        public float x, y, z;
        public float rotY;
    }

    public class MultiplayerManager : MonoBehaviour
    {
        public string serverWebSocketUrl = "wss://ais-dev-dzzcg6jkwfddb7nspv2g6w-831441467722.asia-east1.run.app/ws";
        public string roomId = "bharat-convoy-1";
        public Transform localVehicle;
        public bool isConnected { get; private set; }

        private ClientWebSocket socket;
        private CancellationTokenSource cts;
        private readonly Dictionary<string, RemotePlayerState> remotePlayers = new Dictionary<string, RemotePlayerState>();

        public async void ConnectToServer(string playerName, string vehicleId)
        {
            try
            {
                cts = new CancellationTokenSource();
                socket = new ClientWebSocket();
                await socket.ConnectAsync(new Uri(serverWebSocketUrl), cts.Token);
                isConnected = true;

                string joinJson = $"{{\"type\":\"join\",\"roomId\":\"{roomId}\",\"name\":\"{playerName}\",\"vehicleId\":\"{vehicleId}\"}}";
                await SendRaw(joinJson);
                _ = ReceiveLoop();
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"Multiplayer connection failed: {ex.Message}");
                isConnected = false;
            }
        }

        public async void SendTransformUpdate()
        {
            if (!isConnected || socket == null || localVehicle == null) return;
            Vector3 p = localVehicle.position;
            string payload = $"{{\"type\":\"state\",\"x\":{p.x:F2},\"y\":{p.y:F2},\"z\":{p.z:F2},\"rotY\":{localVehicle.eulerAngles.y:F2}}}";
            await SendRaw(payload);
        }

        private async Task SendRaw(string json)
        {
            if (socket == null || socket.State != WebSocketState.Open) return;
            byte[] bytes = Encoding.UTF8.GetBytes(json);
            await socket.SendAsync(new ArraySegment<byte>(bytes), WebSocketMessageType.Text, true, cts.Token);
        }

        private async Task ReceiveLoop()
        {
            byte[] buffer = new byte[4096];
            while (socket != null && socket.State == WebSocketState.Open && !cts.IsCancellationRequested)
            {
                var result = await socket.ReceiveAsync(new ArraySegment<byte>(buffer), cts.Token);
                if (result.MessageType == WebSocketMessageType.Close) break;
                string msg = Encoding.UTF8.GetString(buffer, 0, result.Count);
                Debug.Log($"[WS] {msg}");
            }
        }

        private void OnDestroy()
        {
            cts?.Cancel();
            socket?.Dispose();
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Core/AudioManager.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Core
{
    public class AudioManager : MonoBehaviour
    {
        public static AudioManager Instance { get; private set; }
        public AudioSource engineSource;
        public AudioSource hornSource;
        public AudioSource ambientWeatherSource;
        public AudioSource sfxSource;

        [Range(0f, 1f)] public float masterVolume = 0.85f;

        private void Awake()
        {
            if (Instance != null && Instance != this) { Destroy(gameObject); return; }
            Instance = this;
            DontDestroyOnLoad(gameObject);
        }

        public void UpdateEnginePitch(float normalizedRpm)
        {
            if (engineSource == null) return;
            engineSource.pitch = Mathf.Lerp(0.75f, 1.95f, Mathf.Clamp01(normalizedRpm));
            engineSource.volume = masterVolume * 0.55f;
        }

        public void PlayHorn(bool active)
        {
            if (hornSource == null) return;
            if (active && !hornSource.isPlaying) hornSource.Play();
            else if (!active && hornSource.isPlaying) hornSource.Stop();
        }
    }
}
`,
  },
];
