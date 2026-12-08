using System.Text.Json;

namespace Ball.Domain.Tracks;

/// <summary>
/// A race track. <see cref="Definition"/> is JSON in the shared track format (shared/src/levels/LevelDef.ts): the working copy the editor saves.
/// Players get <see cref="PublishedDefinition"/>, the copy made by the last <see cref="Publish"/>, so editing never changes a live track by accident.
/// </summary>
public class Track
{
    public const int MaxNameLength = 100;

    public int Id { get; private set; }
    public string Name { get; private set; }
    public string Definition { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset UpdatedAt { get; private set; }
    public string? PublishedDefinition { get; private set; }
    public DateTimeOffset? PublishedAt { get; private set; }

    public bool IsPublished => PublishedAt is not null;

    private Track(string name, string definition, DateTimeOffset createdAt, DateTimeOffset updatedAt)
    {
        Name = name;
        Definition = definition;
        CreatedAt = createdAt;
        UpdatedAt = updatedAt;
    }

    public static Track Create(string name, string definition, DateTimeOffset now)
    {
        Validate(name, definition);
        return new Track(name, definition, now, now);
    }

    /// <summary>Replaces the working copy. The published version stays as it is.</summary>
    public void Update(string name, string definition, DateTimeOffset now)
    {
        Validate(name, definition);
        Name = name;
        Definition = definition;
        UpdatedAt = now;
    }

    /// <summary>Makes the current working copy the version players get.</summary>
    public void Publish(DateTimeOffset now)
    {
        PublishedDefinition = Definition;
        PublishedAt = now;
    }

    private static void Validate(string name, string definition)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(name.Length, MaxNameLength, nameof(name));
        ArgumentException.ThrowIfNullOrWhiteSpace(definition);
        if (!IsJsonObject(definition))
            throw new ArgumentException("A track definition must be a JSON object.", nameof(definition));
    }

    private static bool IsJsonObject(string json)
    {
        try
        {
            using var document = JsonDocument.Parse(json);
            return document.RootElement.ValueKind == JsonValueKind.Object;
        }
        catch (JsonException)
        {
            return false;
        }
    }
}
